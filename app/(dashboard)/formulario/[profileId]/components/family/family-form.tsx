"use client";

import { Loader2, Plus, Calendar as CalendarIcon, Save, ArrowRight, X } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { ptBR } from "date-fns/locale";
import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form as FormType, Profile } from "@prisma/client";
import { format, getYear, differenceInYears } from "date-fns";

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc-client";
import { FIELD_HELP } from "@/lib/form-field-help";
import useFormStore from "@/constants/stores/useFormStore";
import { FamilyFormType } from "@/types";
import { joinPersonName, splitPersonName } from "@/lib/person-name";

const formSchema = z
  .object({
    fatherFirstName: z.string(),
    fatherLastName: z.string(),
    fatherBirthdate: z.date({ message: "Campo obrigatório" }).optional(),
    fatherLiveInTheUSAConfirmation: z.enum(["Sim", "Não"]),
    fatherUSASituation: z.string(),
    motherFirstName: z.string().min(1, { message: "Campo obrigatório" }),
    motherLastName: z.string().min(1, { message: "Campo obrigatório" }),
    motherBirthdate: z.date({ message: "Campo obrigatório" }).optional(),
    motherLiveInTheUSAConfirmation: z.enum(["Sim", "Não"]),
    motherUSASituation: z.string(),
    familyLivingInTheUSAConfirmation: z.enum(["Sim", "Não"]),
    familyLivingInTheUSA: z.array(
      z.object({
        firstName: z.string(),
        lastName: z.string(),
        name: z.string().optional(),
        relation: z.string(),
        situation: z.string(),
      })
    ),
    partnerFirstName: z.string(),
    partnerLastName: z.string(),
    partnerBirthdate: z.date({ message: "Campo obrigatório" }).optional(),
    partnerNationality: z.string(),
    partnerCity: z.string(),
    partnerState: z.string(),
    partnerCountry: z.string(),
    unionDate: z.date({ message: "Campo obrigatório" }).optional(),
    divorceDate: z.date({ message: "Campo obrigatório" }).optional(),
  })
  .superRefine(
    (
      {
        familyLivingInTheUSAConfirmation,
        familyLivingInTheUSA,
        fatherLiveInTheUSAConfirmation,
        fatherUSASituation,
        motherLiveInTheUSAConfirmation,
        motherUSASituation,
      },
      ctx
    ) => {
      if (fatherLiveInTheUSAConfirmation === "Sim" && fatherUSASituation.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: ["fatherUSASituation"],
        });
      }

      if (motherLiveInTheUSAConfirmation === "Sim" && motherUSASituation.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: ["motherUSASituation"],
        });
      }

      if (
        familyLivingInTheUSAConfirmation === "Sim" &&
        familyLivingInTheUSA.length === 1 &&
        familyLivingInTheUSA.filter((item) => !item.firstName?.trim()).length === 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: [`familyLivingInTheUSA.${familyLivingInTheUSA.length - 1}.firstName`],
        });
      }

      if (
        familyLivingInTheUSAConfirmation === "Sim" &&
        familyLivingInTheUSA.length === 1 &&
        familyLivingInTheUSA.filter((item) => !item.lastName?.trim()).length === 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: [`familyLivingInTheUSA.${familyLivingInTheUSA.length - 1}.lastName`],
        });
      }

      if (
        familyLivingInTheUSAConfirmation === "Sim" &&
        familyLivingInTheUSA.length === 1 &&
        familyLivingInTheUSA.filter((item) => item.relation === "").length === 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: [`familyLivingInTheUSA.${familyLivingInTheUSA.length - 1}.relation`],
        });
      }

      if (
        familyLivingInTheUSAConfirmation === "Sim" &&
        familyLivingInTheUSA.length === 1 &&
        familyLivingInTheUSA.filter((item) => item.situation === "").length === 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Campo vazio, preencha para prosseguir",
          path: [`familyLivingInTheUSA.${familyLivingInTheUSA.length - 1}.situation`],
        });
      }
    }
  );

interface Props {
  profileId: string;
  familyForm: FamilyFormType;
  isEditing: boolean;
  isMinor: boolean | undefined;
}

export function FamilyForm({ familyForm, profileId, isEditing, isMinor }: Props) {
  type FamilyRelativeItem = {
    firstName: string;
    lastName: string;
    name: string;
    relation: string;
    situation: string;
  };

  const normalizeRelative = (item: {
    firstName?: string;
    lastName?: string;
    name?: string;
    relation: string;
    situation: string;
  }): FamilyRelativeItem => {
    const firstName = item.firstName?.trim() || splitPersonName(item.name).firstName;
    const lastName = item.lastName?.trim() || splitPersonName(item.name).lastName;
    return {
      firstName,
      lastName,
      name: joinPersonName(firstName, lastName) || item.name || "",
      relation: item.relation ?? "",
      situation: item.situation ?? "",
    };
  };

  const [currentFamilyIndex, setCurrentFamilyIndex] = useState<number>(familyForm.familyLivingInTheUSA.length || 0);
  const [familyLivingInTheUSAItems, setFamilyLivingInTheUSAItems] = useState<FamilyRelativeItem[]>([]);
  const [resetFamilyFields, setResetFamilyFields] = useState<boolean>(false);

  const currentYear = getYear(new Date());
  const { redirectStep, setRedirectStep } = useFormStore();

  const fatherNameSplit = splitPersonName(familyForm.fatherCompleteName);
  const motherNameSplit = splitPersonName(familyForm.motherCompleteName);
  const partnerNameSplit = splitPersonName(familyForm.partnerCompleteName);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fatherFirstName: familyForm.fatherFirstName || fatherNameSplit.firstName || "",
      fatherLastName: familyForm.fatherLastName || fatherNameSplit.lastName || "",
      fatherBirthdate: familyForm.fatherBirthdate ? familyForm.fatherBirthdate : undefined,
      fatherLiveInTheUSAConfirmation: familyForm.fatherLiveInTheUSAConfirmation ? "Sim" : "Não",
      fatherUSASituation: familyForm.fatherUSASituation ? familyForm.fatherUSASituation : "",
      motherFirstName: familyForm.motherFirstName || motherNameSplit.firstName || "",
      motherLastName: familyForm.motherLastName || motherNameSplit.lastName || "",
      motherBirthdate: familyForm.motherBirthdate ? familyForm.motherBirthdate : undefined,
      motherLiveInTheUSAConfirmation: familyForm.motherLiveInTheUSAConfirmation ? "Sim" : "Não",
      motherUSASituation: familyForm.motherUSASituation ? familyForm.motherUSASituation : "",
      familyLivingInTheUSAConfirmation: familyForm.familyLivingInTheUSAConfirmation ? "Sim" : "Não",
      familyLivingInTheUSA:
        familyForm.familyLivingInTheUSA.length > 0
          ? [
              ...familyForm.familyLivingInTheUSA.map(normalizeRelative),
              { firstName: "", lastName: "", name: "", relation: "", situation: "" },
            ]
          : [{ firstName: "", lastName: "", name: "", relation: "", situation: "" }],
      partnerFirstName: familyForm.partnerFirstName || partnerNameSplit.firstName || "",
      partnerLastName: familyForm.partnerLastName || partnerNameSplit.lastName || "",
      partnerBirthdate: familyForm.partnerBirthdate ? familyForm.partnerBirthdate : undefined,
      partnerNationality: familyForm.partnerNationality ? familyForm.partnerNationality : "",
      partnerCity: familyForm.partnerCity ? familyForm.partnerCity : "",
      partnerState: familyForm.partnerState ? familyForm.partnerState : "",
      partnerCountry: familyForm.partnerCountry ? familyForm.partnerCountry : "",
      unionDate: familyForm.unionDate ? familyForm.unionDate : undefined,
      divorceDate: familyForm.divorceDate ? familyForm.divorceDate : undefined,
    },
  });

  const fatherLiveInTheUSAConfirmation = form.watch("fatherLiveInTheUSAConfirmation");
  const motherLiveInTheUSAConfirmation = form.watch("motherLiveInTheUSAConfirmation");
  const familyLivingInTheUSAConfirmation = form.watch("familyLivingInTheUSAConfirmation");
  const familyLivingInTheUSA = form.watch("familyLivingInTheUSA");
  const partnerFirstName = form.watch("partnerFirstName");
  const partnerLastName = form.watch("partnerLastName");
  const partnerBirthdate = form.watch("partnerBirthdate");
  const partnerNationality = form.watch("partnerNationality");
  const partnerCity = form.watch("partnerCity");
  const partnerState = form.watch("partnerState");
  const partnerCountry = form.watch("partnerCountry");
  const unionDate = form.watch("unionDate");
  const divorceDate = form.watch("divorceDate");
  const utils = trpc.useUtils();
  const router = useRouter();
  const maritalStatus = familyForm.maritalStatus;

  const { mutate: submitFamily, isPending } = trpc.formsRouter.submitFamily.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      utils.formsRouter.getForm.invalidate();

      if (data.isEditing) {
        router.push(`/resumo-formulario/${profileId}`);
      } else {
        if (isMinor) {
          router.push(`/formulario/${profileId}?formStep=9`);
        } else {
          router.push(`/formulario/${profileId}?formStep=8`);
        }
      }
    },
    onError: (error) => {
      console.error(error.data);

      if (error.data && error.data.code === "NOT_FOUND") {
        toast.error(error.message);
      } else {
        toast.error("Erro ao enviar as informações do formulário, tente novamente mais tarde");
      }
    },
  });
  const { mutate: saveFamily, isPending: isSavePending } = trpc.formsRouter.saveFamily.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      utils.formsRouter.getForm.invalidate();

      if (data.redirectStep !== undefined) {
        router.push(`/formulario/${profileId}?formStep=${data.redirectStep}`);
      } else {
        router.push("/area-do-cliente");
      }
    },
    onError: (error) => {
      console.error(error.data);

      if (error.data && error.data.code === "NOT_FOUND") {
        toast.error(error.message);
      } else {
        toast.error("Ocorreu um erro ao salvar os dados");
      }
    },
  });

  useEffect(() => {
    if (familyForm.familyLivingInTheUSA.length > 0) {
      setCurrentFamilyIndex(familyForm.familyLivingInTheUSA.length);

      const familyFiltered = familyForm.familyLivingInTheUSA
        .map(normalizeRelative)
        .filter(
          (item) =>
            (item.firstName !== "" && item.lastName !== "" && item.relation !== "") || item.situation !== "",
        );

      setFamilyLivingInTheUSAItems(familyFiltered);
    }
  }, [familyForm]);

  useEffect(() => {
    if (resetFamilyFields) {
      form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.firstName`, "");
      form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.lastName`, "");
      form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.name`, "");
      form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.relation`, "");
      form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.situation`, "");

      setResetFamilyFields(false);
    }
  }, [resetFamilyFields]);

  useEffect(() => {
    if (redirectStep !== null) {
      const values = form.getValues();
      const fatherFirstName =
        values.fatherFirstName !== ""
          ? values.fatherFirstName
          : familyForm.fatherFirstName || fatherNameSplit.firstName || "";
      const fatherLastName =
        values.fatherLastName !== ""
          ? values.fatherLastName
          : familyForm.fatherLastName || fatherNameSplit.lastName || "";
      const motherFirstName =
        values.motherFirstName !== ""
          ? values.motherFirstName
          : familyForm.motherFirstName || motherNameSplit.firstName || "";
      const motherLastName =
        values.motherLastName !== ""
          ? values.motherLastName
          : familyForm.motherLastName || motherNameSplit.lastName || "";

      saveFamily({
        profileId,
        redirectStep,
        fatherFirstName,
        fatherLastName,
        fatherCompleteName: joinPersonName(fatherFirstName, fatherLastName),
        fatherBirthdate: values.fatherBirthdate ?? familyForm.fatherBirthdate,
        fatherLiveInTheUSAConfirmation:
          values.fatherLiveInTheUSAConfirmation ?? (familyForm.fatherLiveInTheUSAConfirmation ? "Sim" : "Não"),
        fatherUSASituation:
          values.fatherUSASituation !== ""
            ? values.fatherUSASituation
            : !familyForm.fatherUSASituation
            ? ""
            : familyForm.fatherUSASituation,
        motherFirstName,
        motherLastName,
        motherCompleteName: joinPersonName(motherFirstName, motherLastName),
        motherBirthdate: values.motherBirthdate ?? familyForm.motherBirthdate,
        motherLiveInTheUSAConfirmation:
          values.motherLiveInTheUSAConfirmation ?? (familyForm.motherLiveInTheUSAConfirmation ? "Sim" : "Não"),
        motherUSASituation:
          values.motherUSASituation !== ""
            ? values.motherUSASituation
            : !familyForm.motherUSASituation
            ? ""
            : familyForm.motherUSASituation,
        familyLivingInTheUSAConfirmation:
          values.familyLivingInTheUSAConfirmation ?? (familyForm.familyLivingInTheUSAConfirmation ? "Sim" : "Não"),
        familyLivingInTheUSA:
          familyLivingInTheUSAItems.length > 0
            ? familyLivingInTheUSAItems
            : familyForm.familyLivingInTheUSA.map(normalizeRelative),
        partnerFirstName:
          values.partnerFirstName !== ""
            ? values.partnerFirstName
            : familyForm.partnerFirstName || partnerNameSplit.firstName || "",
        partnerLastName:
          values.partnerLastName !== ""
            ? values.partnerLastName
            : familyForm.partnerLastName || partnerNameSplit.lastName || "",
        partnerCompleteName: joinPersonName(
          values.partnerFirstName !== ""
            ? values.partnerFirstName
            : familyForm.partnerFirstName || partnerNameSplit.firstName || "",
          values.partnerLastName !== ""
            ? values.partnerLastName
            : familyForm.partnerLastName || partnerNameSplit.lastName || "",
        ),
        partnerBirthdate: values.partnerBirthdate ?? familyForm.partnerBirthdate,
        partnerNationality:
          values.partnerNationality !== ""
            ? values.partnerNationality
            : !familyForm.partnerNationality
            ? ""
            : familyForm.partnerNationality,
        partnerCity:
          values.partnerCity !== "" ? values.partnerCity : !familyForm.partnerCity ? "" : familyForm.partnerCity,
        partnerState:
          values.partnerState !== "" ? values.partnerState : !familyForm.partnerState ? "" : familyForm.partnerState,
        partnerCountry:
          values.partnerCountry !== ""
            ? values.partnerCountry
            : !familyForm.partnerCountry
            ? ""
            : familyForm.partnerCountry,
        unionDate: values.unionDate ?? familyForm.unionDate,
        divorceDate: values.divorceDate ?? familyForm.divorceDate,
      });
      setRedirectStep(null);
    }
  }, [redirectStep, setRedirectStep, saveFamily, profileId]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    let errorCount = 0;

    if (
      maritalStatus === "Separado(a)" ||
      maritalStatus === "Divorciado(a)" ||
      maritalStatus === "Viúvo(a)" ||
      maritalStatus === "Casado(a)" ||
      maritalStatus === "União Estável" ||
      maritalStatus === "Parceiro(a) Doméstico(a)"
    ) {
      if (!partnerFirstName.trim()) {
        form.setError("partnerFirstName", {
          type: "custom",
          message: "Nome é obrigatório",
        });
        errorCount++;
      }

      if (!partnerLastName.trim()) {
        form.setError("partnerLastName", {
          type: "custom",
          message: "Sobrenome é obrigatório",
        });
        errorCount++;
      }

      if (partnerBirthdate === undefined) {
        form.setError("partnerBirthdate", {
          type: "custom",
          message: "Data de nascimento é obrigatória",
        });
        errorCount++;
      }

      if (partnerNationality.length === 0) {
        form.setError("partnerNationality", {
          type: "custom",
          message: "Nacionalidade é obrigatório",
        });
        errorCount++;
      }

      if (partnerCity.length === 0) {
        form.setError("partnerCity", {
          type: "custom",
          message: "Cidade de nascimento é obrigatória",
        });
        errorCount++;
      }

      if (partnerState.length === 0) {
        form.setError("partnerState", {
          type: "custom",
          message: "Estado de nascimento é obrigatório",
        });
        errorCount++;
      }

      if (partnerCountry.length === 0) {
        form.setError("partnerCountry", {
          type: "custom",
          message: "País de nascimento é obrigatório",
        });
        errorCount++;
      }
    }

    if (maritalStatus === "Separado" || maritalStatus === "Divorciado(a)") {
      if (unionDate === undefined) {
        form.setError("unionDate", {
          type: "custom",
          message: "Data da união é obrigatório",
        });
        errorCount++;
      }

      if (divorceDate === undefined) {
        form.setError("divorceDate", {
          type: "custom",
          message: "Data da separação é obrigatório",
        });
        errorCount++;
      }
    }

    if (errorCount > 0) {
      return;
    }

    form.clearErrors();

    const partnerPayload = {
      partnerFirstName: values.partnerFirstName,
      partnerLastName: values.partnerLastName,
      partnerCompleteName: joinPersonName(values.partnerFirstName, values.partnerLastName),
    };

    if (isMinor) {
      submitFamily({
        ...values,
        ...partnerPayload,
        fatherCompleteName: joinPersonName(values.fatherFirstName, values.fatherLastName),
        motherCompleteName: joinPersonName(values.motherFirstName, values.motherLastName),
        familyLivingInTheUSA: familyLivingInTheUSAItems,
        profileId,
        step: 9,
        isEditing,
      });
    } else {
      submitFamily({
        ...values,
        ...partnerPayload,
        fatherCompleteName: joinPersonName(values.fatherFirstName, values.fatherLastName),
        motherCompleteName: joinPersonName(values.motherFirstName, values.motherLastName),
        familyLivingInTheUSA: familyLivingInTheUSAItems,
        profileId,
        step: 8,
        isEditing,
      });
    }
  }

  function onSave() {
    const values = form.getValues();
    const fatherFirstName =
      values.fatherFirstName !== ""
        ? values.fatherFirstName
        : familyForm.fatherFirstName || fatherNameSplit.firstName || "";
    const fatherLastName =
      values.fatherLastName !== ""
        ? values.fatherLastName
        : familyForm.fatherLastName || fatherNameSplit.lastName || "";
    const motherFirstName =
      values.motherFirstName !== ""
        ? values.motherFirstName
        : familyForm.motherFirstName || motherNameSplit.firstName || "";
    const motherLastName =
      values.motherLastName !== ""
        ? values.motherLastName
        : familyForm.motherLastName || motherNameSplit.lastName || "";

    saveFamily({
      profileId,
      fatherFirstName,
      fatherLastName,
      fatherCompleteName: joinPersonName(fatherFirstName, fatherLastName),
      fatherBirthdate: values.fatherBirthdate ?? familyForm.fatherBirthdate,
      fatherLiveInTheUSAConfirmation:
        values.fatherLiveInTheUSAConfirmation ?? (familyForm.fatherLiveInTheUSAConfirmation ? "Sim" : "Não"),
      fatherUSASituation:
        values.fatherUSASituation !== ""
          ? values.fatherUSASituation
          : !familyForm.fatherUSASituation
          ? ""
          : familyForm.fatherUSASituation,
      motherFirstName,
      motherLastName,
      motherCompleteName: joinPersonName(motherFirstName, motherLastName),
      motherBirthdate: values.motherBirthdate ?? familyForm.motherBirthdate,
      motherLiveInTheUSAConfirmation:
        values.motherLiveInTheUSAConfirmation ?? (familyForm.motherLiveInTheUSAConfirmation ? "Sim" : "Não"),
      motherUSASituation:
        values.motherUSASituation !== ""
          ? values.motherUSASituation
          : !familyForm.motherUSASituation
          ? ""
          : familyForm.motherUSASituation,
      familyLivingInTheUSAConfirmation:
        values.familyLivingInTheUSAConfirmation ?? (familyForm.familyLivingInTheUSAConfirmation ? "Sim" : "Não"),
      familyLivingInTheUSA:
        familyLivingInTheUSAItems.length > 0
          ? familyLivingInTheUSAItems
          : familyForm.familyLivingInTheUSA.map(normalizeRelative),
      partnerFirstName:
        values.partnerFirstName !== ""
          ? values.partnerFirstName
          : familyForm.partnerFirstName || partnerNameSplit.firstName || "",
      partnerLastName:
        values.partnerLastName !== ""
          ? values.partnerLastName
          : familyForm.partnerLastName || partnerNameSplit.lastName || "",
      partnerCompleteName: joinPersonName(
        values.partnerFirstName !== ""
          ? values.partnerFirstName
          : familyForm.partnerFirstName || partnerNameSplit.firstName || "",
        values.partnerLastName !== ""
          ? values.partnerLastName
          : familyForm.partnerLastName || partnerNameSplit.lastName || "",
      ),
      partnerBirthdate: values.partnerBirthdate ?? familyForm.partnerBirthdate,
      partnerNationality:
        values.partnerNationality !== ""
          ? values.partnerNationality
          : !familyForm.partnerNationality
          ? ""
          : familyForm.partnerNationality,
      partnerCity:
        values.partnerCity !== "" ? values.partnerCity : !familyForm.partnerCity ? "" : familyForm.partnerCity,
      partnerState:
        values.partnerState !== "" ? values.partnerState : !familyForm.partnerState ? "" : familyForm.partnerState,
      partnerCountry:
        values.partnerCountry !== ""
          ? values.partnerCountry
          : !familyForm.partnerCountry
          ? ""
          : familyForm.partnerCountry,
      unionDate: values.unionDate ?? familyForm.unionDate,
      divorceDate: values.divorceDate ?? familyForm.divorceDate,
    });
  }

  function addFamily() {
    form
      .trigger(
        [
          `familyLivingInTheUSA.${currentFamilyIndex}.firstName`,
          `familyLivingInTheUSA.${currentFamilyIndex}.lastName`,
          `familyLivingInTheUSA.${currentFamilyIndex}.relation`,
          `familyLivingInTheUSA.${currentFamilyIndex}.situation`,
        ],
        { shouldFocus: true }
      )
      .then(() => {
        if (Object.keys(form.formState.errors).length === 0) {
          const current = familyLivingInTheUSA[currentFamilyIndex];
          const normalizedCurrent = normalizeRelative({
            ...current,
            name: joinPersonName(current.firstName, current.lastName),
          });

          form.setValue(`familyLivingInTheUSA.${currentFamilyIndex}.name`, normalizedCurrent.name);
          form.setValue("familyLivingInTheUSA", [
            ...familyLivingInTheUSA.map((item, index) =>
              index === currentFamilyIndex ? normalizedCurrent : normalizeRelative(item),
            ),
            {
              firstName: "",
              lastName: "",
              name: "",
              relation: "",
              situation: "",
            },
          ]);

          const familyFiltered = [
            ...familyLivingInTheUSAItems.filter((_, i) => i !== currentFamilyIndex),
            normalizedCurrent,
          ].filter((item) => item.firstName !== "" || item.lastName !== "" || item.relation !== "" || item.situation !== "");

          setCurrentFamilyIndex((prev) => prev + 1);
          setFamilyLivingInTheUSAItems(familyFiltered);
          setResetFamilyFields(true);
        }
      });
  }

  function removeFamily(index: number) {
    const newArr = familyLivingInTheUSA.filter((_, i) => i !== index);

    form.setValue("familyLivingInTheUSA", newArr);

    const familyFiltered = newArr
      .map(normalizeRelative)
      .filter((item) => item.firstName !== "" && item.lastName !== "" && item.relation !== "" && item.situation !== "");

    setCurrentFamilyIndex((prev) => prev - 1);
    setFamilyLivingInTheUSAItems(familyFiltered);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full flex flex-col flex-grow gap-6">
        <h2 className="w-full text-center text-2xl sm:text-3xl text-foreground font-semibold mb-6">
          Informações Familiares
        </h2>

        <div className="w-full flex flex-col gap-12 justify-between flex-grow">
          <div className="w-full flex flex-col">
            <span className="text-foreground text-base font-medium mb-6">
              Inserir todos os dados, mesmo se falecidos
            </span>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="fatherFirstName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Nome do pai
                    </FormLabel>

                    <FormControl>
                      <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fatherLastName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Sobrenome do pai
                    </FormLabel>

                    <FormControl>
                      <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="fatherBirthdate"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Data de nascimento do pai
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            disabled={isPending || isSavePending}
                            variant="date"
                            className={cn("!mt-auto", !field.value && "text-muted-foreground")}
                          >
                            <CalendarIcon strokeWidth={1.5} className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                            <div className="w-[2px] h-full bg-muted rounded-full flex-shrink-0" />

                            {field.value ? (
                              format(field.value, "PPP", {
                                locale: ptBR,
                              })
                            ) : (
                              <span className="text-muted-foreground">Selecione a data</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={ptBR}
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={currentYear}
                          classNames={{
                            day_hidden: "invisible",
                            dropdown: "px-2 py-1.5 bg-[#2E3675]/80 text-white text-sm focus-visible:outline-none",
                            caption_dropdowns: "flex gap-3",
                            vhidden: "hidden",
                            caption_label: "hidden",
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="fatherLiveInTheUSAConfirmation"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentInUsaStatus}>
                      Seu pai se encontra nos EUA?
                    </FormLabel>

                    <FormControl>
                      <RadioGroup
                        disabled={isPending || isSavePending}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Não" />
                          </FormControl>

                          <FormLabel className="font-normal">Não</FormLabel>
                        </FormItem>

                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Sim" />
                          </FormControl>

                          <FormLabel className="font-normal">Sim</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fatherUSASituation"
                render={({ field }) => (
                  <FormItem
                    className={cn(
                      "w-full bg-secondary rounded-xl p-4 flex flex-col gap-2",
                      fatherLiveInTheUSAConfirmation === "Não" && "hidden"
                    )}
                  >
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentInUsaStatus}>
                      Em qual situação? (trabalhando legalmente, passeando, etc)
                    </FormLabel>

                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="!mt-auto" disabled={isPending}>
                          <SelectValue placeholder="Selecione a opção" />
                        </SelectTrigger>
                      </FormControl>

                      <SelectContent>
                        <SelectItem value="Cidadão Dos EUA">Cidadão Dos EUA</SelectItem>

                        <SelectItem value="Residente Permanente Legal Dos EUA">
                          Residente Permanente Legal Dos EUA
                        </SelectItem>

                        <SelectItem value="Não Imigrante">Não Imigrante</SelectItem>

                        <SelectItem value="Outro/Não Sei">Outro/Não Sei</SelectItem>
                      </SelectContent>
                    </Select>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="motherFirstName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Nome da mãe*
                    </FormLabel>

                    <FormControl>
                      <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="motherLastName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Sobrenome da mãe*
                    </FormLabel>

                    <FormControl>
                      <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="motherBirthdate"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentsEvenDeceased}>
                      Data de nascimento da mãe
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            disabled={isPending || isSavePending}
                            variant="date"
                            className={cn("!mt-auto", !field.value && "text-muted-foreground")}
                          >
                            <CalendarIcon strokeWidth={1.5} className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                            <div className="w-[2px] h-full bg-muted rounded-full flex-shrink-0" />

                            {field.value ? (
                              format(field.value, "PPP", {
                                locale: ptBR,
                              })
                            ) : (
                              <span className="text-muted-foreground">Selecione a data</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={ptBR}
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={currentYear}
                          classNames={{
                            day_hidden: "invisible",
                            dropdown: "px-2 py-1.5 bg-[#2E3675]/80 text-white text-sm focus-visible:outline-none",
                            caption_dropdowns: "flex gap-3",
                            vhidden: "hidden",
                            caption_label: "hidden",
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6 mb-6">
              <FormField
                control={form.control}
                name="motherLiveInTheUSAConfirmation"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentInUsaStatus}>
                      Sua mãe se encontra nos EUA?
                    </FormLabel>

                    <FormControl>
                      <RadioGroup
                        disabled={isPending || isSavePending}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Não" />
                          </FormControl>

                          <FormLabel className="font-normal">Não</FormLabel>
                        </FormItem>

                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Sim" />
                          </FormControl>

                          <FormLabel className="font-normal">Sim</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="motherUSASituation"
                render={({ field }) => (
                  <FormItem
                    className={cn(
                      "w-full bg-secondary rounded-xl p-4 flex flex-col gap-2",
                      motherLiveInTheUSAConfirmation === "Não" && "hidden"
                    )}
                  >
                    <FormLabel className="text-foreground" help={FIELD_HELP.parentInUsaStatus}>
                      Em qual situação? (trabalhando legalmente, passeando, etc)
                    </FormLabel>

                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="!mt-auto" disabled={isPending}>
                          <SelectValue placeholder="Selecione a opção" />
                        </SelectTrigger>
                      </FormControl>

                      <SelectContent>
                        <SelectItem value="Cidadão Dos EUA">Cidadão Dos EUA</SelectItem>

                        <SelectItem value="Residente Permanente Legal Dos EUA">
                          Residente Permanente Legal Dos EUA
                        </SelectItem>

                        <SelectItem value="Não Imigrante">Não Imigrante</SelectItem>

                        <SelectItem value="Outro/Não Sei">Outro/Não Sei</SelectItem>
                      </SelectContent>
                    </Select>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div className="w-full grid grid-cols-1 gap-x-4 gap-y-6 mb-10">
              <FormField
                control={form.control}
                name="familyLivingInTheUSAConfirmation"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.relativesInUsa}>
                      Excluindo os pais, há alguém da sua família nos EUA?
                    </FormLabel>

                    <FormControl>
                      <RadioGroup
                        disabled={isPending || isSavePending}
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Não" />
                          </FormControl>

                          <FormLabel className="font-normal">Não</FormLabel>
                        </FormItem>

                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="Sim" />
                          </FormControl>

                          <FormLabel className="font-normal">Sim</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <div
                className={cn(
                  "w-full bg-secondary rounded-xl p-4 space-y-6",
                  familyLivingInTheUSAConfirmation === "Não" && "hidden"
                )}
              >
                <span className="text-foreground text-base font-medium">Em caso afirmativo, informe:</span>

                <div className="w-full flex flex-col gap-4">
                  <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name={`familyLivingInTheUSA.${currentFamilyIndex}.firstName`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col gap-2">
                          <FormLabel className="text-foreground">Nome</FormLabel>

                          <FormControl>
                            <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                          </FormControl>

                          <FormMessage className="text-sm text-destructive" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`familyLivingInTheUSA.${currentFamilyIndex}.lastName`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col gap-2">
                          <FormLabel className="text-foreground">Sobrenome</FormLabel>

                          <FormControl>
                            <Input className="!mt-auto" disabled={isPending || isSavePending} {...field} />
                          </FormControl>

                          <FormMessage className="text-sm text-destructive" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`familyLivingInTheUSA.${currentFamilyIndex}.relation`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col gap-2">
                          <FormLabel className="text-foreground">Relação Parental</FormLabel>

                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="!mt-auto" disabled={isPending || isSavePending}>
                                <SelectValue placeholder="Selecione a relação parental" />
                              </SelectTrigger>
                            </FormControl>

                            <SelectContent>
                              <SelectItem value="Irmão/Irmã">Irmão/Irmã</SelectItem>

                              <SelectItem value="Filho(a)">Filho(a)</SelectItem>

                              <SelectItem value="Conjugê">Conjugê</SelectItem>

                              <SelectItem value="Noivo(a)">Noivo(a)</SelectItem>

                              <SelectItem value="Outro Parente">Outro Parente</SelectItem>
                            </SelectContent>
                          </Select>

                          <FormMessage className="text-sm text-destructive" />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name={`familyLivingInTheUSA.${currentFamilyIndex}.situation`}
                    render={({ field }) => (
                      <FormItem className="flex flex-col gap-2">
                        <FormLabel className="text-foreground">Situação</FormLabel>

                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="!mt-auto" disabled={isPending}>
                              <SelectValue placeholder="Selecione a opção" />
                            </SelectTrigger>
                          </FormControl>

                          <SelectContent>
                            <SelectItem value="Cidadão dos EUA">Cidadão dos EUA</SelectItem>

                            <SelectItem value="Residente Permanente Legal dos EUA (LPR)">
                              Residente Permanente Legal dos EUA (LPR)
                            </SelectItem>

                            <SelectItem value="Não Imigrante">Não Imigrante</SelectItem>

                            <SelectItem value="Outro/Não Sei">Outro/Não Sei</SelectItem>
                          </SelectContent>
                        </Select>

                        <FormMessage className="text-sm text-destructive" />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="w-full lg:flex">
                  <Button
                    type="button"
                    size="xl"
                    className="px-3 w-full flex items-center gap-2 lg:w-fit"
                    disabled={isPending || isSavePending}
                    onClick={addFamily}
                  >
                    Adicionar
                    <Plus />
                  </Button>
                </div>

                {familyLivingInTheUSAItems.length > 0 && (
                  <div className="w-full flex flex-col sm:flex-row sm:flex-wrap gap-2">
                    {familyLivingInTheUSAItems.map((item, index) => (
                      <div
                        key={`otherName-${index}`}
                        className="w-full py-2 px-4 bg-primary/50 rounded-xl flex items-center gap-2 group sm:w-fit"
                      >
                        <div className="w-full flex flex-col items-center gap-2">
                          <span className="text-sm font-medium text-white">
                            Nome: {item.name || joinPersonName(item.firstName, item.lastName)}
                          </span>

                          <div className="w-full h-px bg-primary" />

                          <span className="text-sm font-medium text-white">Relação: {item.relation}</span>
                        </div>

                        <Button
                          type="button"
                          variant="link"
                          size="icon"
                          className="size-5 hidden opacity-0 transition-all group-hover:block group-hover:opacity-100"
                          disabled={isPending || isSavePending}
                          onClick={() => removeFamily(index)}
                        >
                          <X strokeWidth={1} size={20} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* TODO: colocar campos obrigatórios */}
            <span
              className={cn("text-foreground text-base font-medium mb-6", {
                hidden: maritalStatus === "Solteiro(a)",
              })}
            >
              {maritalStatus === "Divorciado(a)" || maritalStatus === "Separado(a)" ? (
                <>Dados do ex-cônjuge</>
              ) : maritalStatus === "Viúvo(a)" ? (
                <>Dados do cônjuge falecido</>
              ) : maritalStatus === "Casado(a)" ||
                maritalStatus === "União Estável" ||
                maritalStatus === "Parceiro(a) Doméstico(a)" ? (
                <>Dados do cônjuge</>
              ) : null}
            </span>

            <div
              className={cn("w-full grid grid-cols-1 sm:grid-cols-4 gap-x-4 gap-y-6 mb-6", {
                hidden: maritalStatus === "Solteiro(a)",
              })}
            >
              <FormField
                control={form.control}
                name="partnerFirstName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.spouseRequired}>
                      Nome
                    </FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="partnerLastName"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.spouseRequired}>
                      Sobrenome
                    </FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="partnerBirthdate"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.spouseRequired}>
                      Data de nascimento
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            disabled={isPending || isSavePending}
                            variant="date"
                            className={cn(!field.value && "text-muted-foreground")}
                          >
                            <CalendarIcon strokeWidth={1.5} className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                            <div className="w-[2px] h-full bg-muted rounded-full flex-shrink-0" />

                            {field.value ? (
                              format(field.value, "PPP", {
                                locale: ptBR,
                              })
                            ) : (
                              <span className="text-muted-foreground">Selecione a data</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={ptBR}
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={currentYear}
                          classNames={{
                            day_hidden: "invisible",
                            dropdown: "px-2 py-1.5 bg-[#2E3675]/80 text-white text-sm focus-visible:outline-none",
                            caption_dropdowns: "flex gap-3",
                            vhidden: "hidden",
                            caption_label: "hidden",
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="partnerNationality"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground">Nacionalidade</FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <div
              className={cn("w-full grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-6 mb-10", {
                hidden: maritalStatus === "Solteiro(a)",
              })}
            >
              <FormField
                control={form.control}
                name="partnerCity"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground">Cidade de nascimento</FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="partnerState"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground">Estado de nascimento</FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="partnerCountry"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground">País de nascimento</FormLabel>

                    <FormControl>
                      <Input disabled={isPending || isSavePending} {...field} />
                    </FormControl>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>

            <span
              className={cn("text-foreground text-base font-medium mb-6", {
                hidden:
                  maritalStatus === "Solteiro(a)" ||
                  maritalStatus === "Casado(a)" ||
                  maritalStatus === "Viúvo(a)" ||
                  maritalStatus === "União Estável" ||
                  maritalStatus === "Parceiro(a) Doméstico(a)",
              })}
            >
              Se separado(a) ou divorciado(a)
            </span>

            <div
              className={cn("w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6", {
                hidden:
                  maritalStatus === "Solteiro(a)" ||
                  maritalStatus === "Casado(a)" ||
                  maritalStatus === "Viúvo(a)" ||
                  maritalStatus === "União Estável" ||
                  maritalStatus === "Parceiro(a) Doméstico(a)",
              })}
            >
              <FormField
                control={form.control}
                name="unionDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.spouseRequired}>
                      Data da união
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            disabled={isPending || isSavePending}
                            variant="date"
                            className={cn(!field.value && "text-muted-foreground")}
                          >
                            <CalendarIcon strokeWidth={1.5} className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                            <div className="w-[2px] h-full bg-muted rounded-full flex-shrink-0" />

                            {field.value ? (
                              format(field.value, "PPP", {
                                locale: ptBR,
                              })
                            ) : (
                              <span className="text-muted-foreground">Selecione a data</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={ptBR}
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={currentYear}
                          classNames={{
                            day_hidden: "invisible",
                            dropdown: "px-2 py-1.5 bg-[#2E3675]/80 text-white text-sm focus-visible:outline-none",
                            caption_dropdowns: "flex gap-3",
                            vhidden: "hidden",
                            caption_label: "hidden",
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="divorceDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col gap-2">
                    <FormLabel className="text-foreground" help={FIELD_HELP.spouseRequired}>
                      Data da separação
                    </FormLabel>

                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            disabled={isPending || isSavePending}
                            variant="date"
                            className={cn(!field.value && "text-muted-foreground")}
                          >
                            <CalendarIcon strokeWidth={1.5} className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                            <div className="w-[2px] h-full bg-muted rounded-full flex-shrink-0" />

                            {field.value ? (
                              format(field.value, "PPP", {
                                locale: ptBR,
                              })
                            ) : (
                              <span className="text-muted-foreground">Selecione a data</span>
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>

                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          locale={ptBR}
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                          captionLayout="dropdown"
                          fromYear={1900}
                          toYear={currentYear}
                          classNames={{
                            day_hidden: "invisible",
                            dropdown: "px-2 py-1.5 bg-[#2E3675]/80 text-white text-sm focus-visible:outline-none",
                            caption_dropdowns: "flex gap-3",
                            vhidden: "hidden",
                            caption_label: "hidden",
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>

                    <FormMessage className="text-sm text-destructive" />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="w-full flex flex-col-reverse items-center gap-4 sm:flex-row sm:justify-end">
            {isEditing ? (
              <>
                <Button
                  size="xl"
                  variant="outline"
                  type="button"
                  className="w-full flex items-center gap-2 sm:w-fit"
                  disabled={isPending || isSavePending}
                  onClick={() => router.push(`/resumo-formulario/${profileId}`)}
                >
                  Cancelar
                </Button>

                <Button
                  size="xl"
                  type="submit"
                  className="w-full flex items-center gap-2 sm:w-fit"
                  disabled={isPending || isSavePending}
                >
                  {isPending ? (
                    <>
                      Salvando
                      <Loader2 className="size-5 animate-spin" strokeWidth={1.5} />
                    </>
                  ) : (
                    <>
                      Salvar
                      <Save className="size-5" strokeWidth={1.5} />
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="xl"
                  variant="outline"
                  type="button"
                  className="w-full flex items-center gap-2 sm:w-fit"
                  disabled={isPending || isSavePending}
                  onClick={onSave}
                >
                  {isSavePending ? (
                    <>
                      Salvando
                      <Loader2 className="size-5 animate-spin" strokeWidth={1.5} />
                    </>
                  ) : (
                    <>
                      Salvar
                      <Save className="size-5" strokeWidth={1.5} />
                    </>
                  )}
                </Button>

                <Button
                  size="xl"
                  type="submit"
                  className="w-full flex items-center gap-2 sm:w-fit"
                  disabled={isPending || isSavePending}
                >
                  {isPending ? (
                    <>
                      Enviando
                      <Loader2 className="size-5 animate-spin" strokeWidth={1.5} />
                    </>
                  ) : (
                    <>
                      Proximo
                      <ArrowRight className="size-5" strokeWidth={1.5} />
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </form>
    </Form>
  );
}
