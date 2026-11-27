import { format } from "date-fns";
import { Category, Form, Profile, StatusForm, VisaClass } from "@prisma/client";

import {
  countryCeac,
  maritalStatusCeac,
  occupationCeac,
  parseLengthOfStay,
  payerCeac,
  relationshipCeac,
  streetLines,
  usStatusCeac,
} from "@/lib/ds160-ceac-values";
import {
  joinPersonName,
  normalizeTravelCompanion,
  splitPersonName,
} from "@/lib/person-name";

export const CEAC_URL = "https://ceac.state.gov/GenNIV/Default.aspx";

export const CEAC_PAGES = [
  { id: "personal1", title: "Personal 1", subtitle: "Dados pessoais" },
  { id: "personal2", title: "Personal 2", subtitle: "Nacionalidade e documentos" },
  { id: "travel", title: "Travel", subtitle: "Sobre a viagem" },
  { id: "companions", title: "Travel Companions", subtitle: "Acompanhante da viagem" },
  { id: "previous", title: "Previous U.S. Travel", subtitle: "Viagens anteriores" },
  { id: "address", title: "Address and Phone", subtitle: "Endereço e contatos" },
  { id: "passport", title: "Passport", subtitle: "Passaporte" },
  { id: "uscontact", title: "U.S. Contact", subtitle: "Contato nos EUA" },
  { id: "family", title: "Family", subtitle: "Família" },
  { id: "work", title: "Work / Education / Training", subtitle: "Trabalho e educação" },
  { id: "security", title: "Security and Background", subtitle: "Segurança" },
] as const;

export type CeacPageId = (typeof CEAC_PAGES)[number]["id"];

export type CeacField = {
  id: string;
  label: string;
  hint?: string;
  /** Valor exibido / copiado (datas em dd/mmm/yyyy). */
  value: string;
  /** Valor enviado ao CEAC; se omitido, usa `value`. */
  transferValue?: string;
};

const MONTHS_PT_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export type Ds160Packet = {
  profile: Pick<
    Profile,
    | "id"
    | "name"
    | "category"
    | "statusForm"
    | "formLocked"
    | "visaClass"
    | "visaType"
    | "DSNumber"
    | "protocol"
    | "ds160ReviewStatus"
    | "ds160ReviewedPages"
    | "formReturnNote"
    | "updatedAt"
  >;
  user: {
    name: string;
    email: string;
    group: string | null;
    cpf: string | null;
  };
  form: Form | null;
};

function upper(value?: string | null) {
  return value?.trim() ? value.trim().toUpperCase() : "";
}

function yesNo(value?: boolean | null) {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "";
}

function dna(value?: string | null) {
  const text = value?.trim();
  return text ? text : "Does Not Apply";
}

function parseDate(value?: Date | string | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/** Formato CEAC (transferência automática). */
function ceacDate(value?: Date | string | null) {
  const date = parseDate(value);
  if (!date) return "";
  return format(date, "MM/dd/yyyy");
}

/** Formato para copiar/colar manual no Preencher DS-160 (ex.: 01/ago/2026). */
function displayDate(value?: Date | string | null) {
  const date = parseDate(value);
  if (!date) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTHS_PT_SHORT[date.getMonth()];
  return `${day}/${month}/${date.getFullYear()}`;
}

function parentParts(form: Form, which: "father" | "mother") {
  const firstStored = which === "father" ? form.fatherFirstName : form.motherFirstName;
  const lastStored = which === "father" ? form.fatherLastName : form.motherLastName;
  const complete = which === "father" ? form.fatherCompleteName : form.motherCompleteName;
  const split = splitPersonName(complete);
  return {
    firstName: firstStored?.trim() || split.firstName,
    lastName: lastStored?.trim() || split.lastName,
  };
}

function resolveOtherNames(form: Form): PrismaJson.otherNamesType[] {
  const parts = (form as Form & { otherNamesParts?: PrismaJson.otherNamesType[] }).otherNamesParts;
  if (Array.isArray(parts) && parts.length > 0) {
    return parts.filter((p) => p?.firstName?.trim() || p?.lastName?.trim());
  }
  return (form.otherNames ?? [])
    .filter(Boolean)
    .map((full) => {
      const split = splitPersonName(full);
      return { firstName: split.firstName, lastName: split.lastName };
    });
}

function visitLength(item: PrismaJson.USALastTravelType) {
  if (item.lengthNumber != null && item.lengthUnit) {
    return parseLengthOfStay(`${item.lengthNumber} ${item.lengthUnit}`);
  }
  return parseLengthOfStay(item.estimatedTime);
}

function relativeParts(item: PrismaJson.familyLivingInTheUSAType) {
  if (item.firstName?.trim() || item.lastName?.trim()) {
    return { firstName: item.firstName?.trim() ?? "", lastName: item.lastName?.trim() ?? "" };
  }
  const split = splitPersonName(item.name);
  return { firstName: split.firstName, lastName: split.lastName };
}

function supervisorParts(job: PrismaJson.previousJobsType) {
  if (job.supervisorFirstName?.trim() || job.supervisorLastName?.trim()) {
    return {
      firstName: job.supervisorFirstName?.trim() ?? "",
      lastName: job.supervisorLastName?.trim() ?? "",
    };
  }
  const split = splitPersonName(job.supervisorName);
  return { firstName: split.firstName, lastName: split.lastName };
}

function partnerNameParts(form: Form) {
  const first = (form as Form & { partnerFirstName?: string | null }).partnerFirstName?.trim();
  const last = (form as Form & { partnerLastName?: string | null }).partnerLastName?.trim();
  if (first || last) return { firstName: first ?? "", lastName: last ?? "" };
  return splitPersonName(form.partnerCompleteName);
}

function visaClassLabel(value?: VisaClass | null) {
  switch (value) {
    case "B1":
      return "B1 - BUSINESS";
    case "B2_B1":
      return "B1/B2 - TOURISM/BUSINESS";
    case "O1":
      return "O1";
    case "O2":
      return "O2";
    case "O3":
      return "O3";
    default:
      return "";
  }
}

function passportTypeLabel(value?: string | null) {
  switch (value) {
    case "Oficial":
      return "Official";
    case "Diplomático":
      return "Diplomatic";
    case "Outro":
      return "Other";
    default:
      return "Regular";
  }
}

function field(
  id: string,
  label: string,
  value: string,
  hint?: string,
  transferValue?: string,
): CeacField {
  return {
    id,
    label,
    hint,
    value,
    ...(transferValue !== undefined ? { transferValue } : {}),
  };
}

export function buildCeacPages(packet: Ds160Packet): Record<CeacPageId, CeacField[]> {
  const form = packet.form;
  const profile = packet.profile;
  const empty: CeacField[] = [];

  if (!form) {
    return {
      personal1: empty,
      personal2: empty,
      travel: empty,
      companions: empty,
      previous: empty,
      address: empty,
      passport: empty,
      uscontact: empty,
      family: empty,
      work: empty,
      security: empty,
    };
  }

  const otherTels = (form.otherTel ?? []).filter(Boolean);
  const languages = (form.languages ?? []).filter(Boolean);
  const travels = (form.fiveYearsOtherCountryTravels ?? []).filter(Boolean);
  const orgs = (form.socialOrganization ?? []).filter(Boolean);
  const companions = ((form.otherPeopleTraveling ?? []) as PrismaJson.otherPeopleTravelingType[]).map(
    normalizeTravelCompanion,
  );
  const usaTravel = (form.USALastTravel ?? []) as PrismaJson.USALastTravelType[];
  const familyUsa = (form.familyLivingInTheUSA ?? []) as PrismaJson.familyLivingInTheUSAType[];
  const previousJobs = (form.previousJobs ?? []) as PrismaJson.previousJobsType[];
  const courses = (form.courses ?? []) as PrismaJson.coursesType[];
  const license = form.americanLicense as PrismaJson.americanLicenseType | null;
  const otherNameParts = resolveOtherNames(form);
  const homeStreet = streetLines({
    street: form.address,
    number: form.addressNumber,
    complement: form.complement,
    district: form.district,
  });
  const mailStreet = streetLines({
    street: form.postalStreet,
    number: form.postalAddressNumber,
    complement: form.postalComplement,
    district: form.postalDistrict,
  });
  const stayLength = parseLengthOfStay(form.estimatedTimeOnUSA);
  const partner = partnerNameParts(form);
  const formExt = form as Form & {
    usaContactKind?: string | null;
    organizationOrUSAResidentFirstName?: string | null;
    organizationOrUSAResidentLastName?: string | null;
    payerFirstName?: string | null;
    payerLastName?: string | null;
    payerStreet?: string | null;
    payerCity?: string | null;
    payerState?: string | null;
    payerZip?: string | null;
    payerCountry?: string | null;
    tribeName?: string | null;
  };
  const contactKind = formExt.usaContactKind?.trim() || "";
  const contactPersonFirst =
    formExt.organizationOrUSAResidentFirstName?.trim() ||
    (contactKind === "organizacao" ? "" : splitPersonName(form.organizationOrUSAResidentName).firstName);
  const contactPersonLast =
    formExt.organizationOrUSAResidentLastName?.trim() ||
    (contactKind === "organizacao" ? "" : splitPersonName(form.organizationOrUSAResidentName).lastName);
  const contactOrgName =
    contactKind === "pessoa"
      ? ""
      : upper(
          form.organizationOrUSAResidentName ||
            joinPersonName(contactPersonFirst, contactPersonLast) ||
            "",
        );

  return {
    personal1: [
      field("surnames", "Surnames (as in passport)", upper(form.lastName)),
      field("given", "Given Names (as in passport)", upper(form.firstName)),
      field("native", "Full Name in Native Alphabet", dna(form.fullNameNative)),
      field("otherNamesQ", "Have you ever used other names?", yesNo(form.otherNamesConfirmation)),
      ...otherNameParts.flatMap((part, index) => {
        const n = index + 1;
        return [
          field(`otherName${n}Surname`, `Other Surname ${n}`, upper(part.lastName)),
          field(`otherName${n}Given`, `Other Given Names ${n}`, upper(part.firstName)),
        ];
      }),
      field("telecode", "Telecode that represents your name?", yesNo(form.warNameConfirmation)),
      field("telecodeName", "Telecode Name", form.warName ?? ""),
      field("sex", "Sex", form.sex === "Feminino" ? "Female" : form.sex === "Masculino" ? "Male" : ""),
      field("marital", "Marital Status", maritalStatusCeac(form.maritalStatus)),
      field("dob", "Date of Birth", displayDate(form.birthDate), undefined, ceacDate(form.birthDate)),
      field("birthCity", "City of Birth", upper(form.birthCity)),
      field("birthState", "State/Province of Birth", upper(form.birthState)),
      field("birthCountry", "Country/Region of Birth", countryCeac(form.birthCountry)),
    ],
    personal2: [
      field("nationality", "Country/Region of Origin (Nationality)", countryCeac(form.originCountry)),
      field("otherNatQ", "Do you hold or have you held any nationality other than the one indicated above on nationality?", yesNo(form.otherNationalityConfirmation)),
      field("otherNat", "Other Country/Region of Nationality", countryCeac(form.otherNationalityCountry)),
      field("otherNatPass", "Passport Number of Other Nationality", form.otherNationalityPassport ?? ""),
      field("otherResQ", "Are you a permanent resident of a country/region other than your country/region of origin (nationality) indicated above?", yesNo(form.otherCountryResidentConfirmation)),
      field("otherRes", "Other Permanent Resident Country/Region", countryCeac(form.otherCountryResident)),
      field("nationalId", "National Identification Number", dna(form.cpf ?? packet.user.cpf), "CPF"),
      field("ssn", "U.S. Social Security Number", dna(form.USSocialSecurityNumber)),
      field("itin", "U.S. Taxpayer ID Number", dna(form.USTaxpayerIDNumber)),
    ],
    address: [
      field("street1", "Home Address Street Address (Line 1)", homeStreet.line1),
      field("street2", "Home Address Street Address (Line 2)", homeStreet.line2 || "Does Not Apply"),
      field("city", "Home Address City", upper(form.city)),
      field("state", "Home Address State/Province", upper(form.state)),
      field("postal", "Home Address Postal Zone/ZIP Code", form.cep ?? ""),
      field("country", "Home Address Country/Region", countryCeac(form.country)),
      field("mailingQ", "Is your mailing address the same as your home address?", yesNo(form.postalAddressConfirmation === false ? true : form.postalAddressConfirmation === true ? false : null)),
      field("mailingStreet1", "Mailing Address Street Address (Line 1)", mailStreet.line1),
      field("mailingStreet2", "Mailing Address Street Address (Line 2)", mailStreet.line2 || "Does Not Apply"),
      field("mailingCity", "Mailing Address City", upper(form.postalCity)),
      field("mailingState", "Mailing Address State/Province", upper(form.postalState)),
      field("mailingPostal", "Mailing Address Postal Zone/ZIP Code", form.postalCep ?? ""),
      field("mailingCountry", "Mailing Address Country/Region", countryCeac(form.postalCountry)),
      field("primaryPhone", "Primary Phone Number", form.cel ?? ""),
      field("secondaryPhone", "Secondary Phone Number", dna(form.tel)),
      field("workPhone", "Work Phone Number", dna(form.workPhone)),
      field("email", "Email Address", form.email ?? ""),
      field("otherPhoneQ", "Have you used any other phone numbers in the last five years?", yesNo(form.fiveYearsOtherTelConfirmation)),
      ...otherTels.map((tel, index) =>
        field(`otherPhone${index + 1}`, `Additional Phone ${index + 1}`, tel),
      ),
      field("otherEmailQ", "Have you used any other email addresses in the last five years?", yesNo(form.fiveYearsOtherEmailConfirmation)),
      field("otherEmail", "Additional Email Address", form.otherEmail ?? ""),
      field("socialPlatform1", "Social Media Provider/Platform", form.facebook ? "FACEBOOK" : ""),
      field("socialId1", "Social Media Identifier", form.facebook ?? ""),
      field("socialPlatform2", "Social Media Provider/Platform", form.instagram ? "INSTAGRAM" : ""),
      field("socialId2", "Social Media Identifier", form.instagram ?? ""),
      field("socialPlatform3", "Social Media Provider/Platform", form.linkedin ? "LINKEDIN" : ""),
      field("socialId3", "Social Media Identifier", form.linkedin ?? ""),
      field("socialPlatform4", "Social Media Provider/Platform", form.othersSocialMedia ? "OTHER" : ""),
      field("socialId4", "Social Media Identifier", form.othersSocialMedia ?? ""),
    ],
    passport: [
      field("pptType", "Passport/Travel Document Type", passportTypeLabel(form.passportDocumentType)),
      field("pptNumber", "Passport Number", upper(form.passportNumber)),
      field("bookNumber", "Passport Book Number", dna(form.bookNumber)),
      field("pptCountry", "Country/Authority that Issued Passport/Travel Document", countryCeac(form.passportIssuingCountry)),
      field("pptCity", "City where Issued", upper(form.passportCity)),
      field("pptState", "State/Province where Issued", upper(form.passportState)),
      field("pptIssue", "Issuance Date", displayDate(form.passportIssuingDate), undefined, ceacDate(form.passportIssuingDate)),
      field("pptExpire", "Expiration Date", displayDate(form.passportExpireDate), undefined, ceacDate(form.passportExpireDate)),
      field("lostQ", "Have you ever lost a passport or had one stolen?", yesNo(form.passportLostConfirmation)),
      field("lostNumber", "Lost/Stolen Passport Number", form.lostPassportNumber ?? ""),
      field("lostCountry", "Country/Authority that Issued Lost/Stolen Passport", countryCeac(form.lostPassportCountry)),
      field("lostDetails", "Explain Lost/Stolen Passport", form.lostPassportDetails ?? ""),
    ],
    travel: [
      field("purpose", "Purpose of Trip to the U.S.", visaClassLabel(profile.visaClass)),
      field("plansQ", "Have you made specific travel plans?", yesNo(form.travelItineraryConfirmation)),
      field("arriveDate", "Intended Date of Arrival", displayDate(form.USAPreviewArriveDate), undefined, ceacDate(form.USAPreviewArriveDate)),
      field("arriveFlight", "Arrival Flight", form.arriveFlyNumber ?? ""),
      field("arriveCity", "Arrival City", upper(form.arriveCity)),
      field("departDate", "Intended Date of Departure", displayDate(form.USAPreviewReturnDate), undefined, ceacDate(form.USAPreviewReturnDate)),
      field("departFlight", "Departure Flight", form.returnFlyNumber ?? ""),
      field("departCity", "Departure City", upper(form.returnCity)),
      field("lengthNumber", "Intended Length of Stay - Number", stayLength.number),
      field("lengthUnit", "Intended Length of Stay - Unit", stayLength.unit),
      field("locations", "Address Where You Will Stay in the U.S. / Locations", form.visitLocations ?? ""),
      field("stayQ", "Do you have the U.S. stay address?", yesNo(form.hasAddressInUSA)),
      field("stayAddress", "Street Address (Line 1) in the U.S.", upper(form.USACompleteAddress)),
      field("stayZip", "ZIP Code", form.USAZipCode ?? ""),
      field("stayCity", "City", upper(form.USACity)),
      field("stayState", "State", form.USAState ?? ""),
      field("payer", "Person/Entity Paying for Your Trip", payerCeac(form.payer)),
      field("payerSurname", "Surnames of Person Paying for Trip", upper(formExt.payerLastName)),
      field("payerGiven", "Given Names of Person Paying for Trip", upper(formExt.payerFirstName)),
      field(
        "payerOrg",
        "Name of Company/Organization Paying for Trip",
        form.payer === "Outra pessoa" ? "" : upper(form.payerNameOrCompany),
      ),
      field("payerTel", "Telephone Number", form.payerTel ?? ""),
      field("payerEmail", "Email Address", form.payerEmail ?? ""),
      field("payerRelation", "Relationship to You", relationshipCeac(form.payerRelation)),
      field("payerStreet1", "Payer Street Address (Line 1)", upper(formExt.payerStreet) || upper(form.payerAddress)),
      field("payerCity", "Payer City", upper(formExt.payerCity)),
      field("payerState", "Payer State/Province", upper(formExt.payerState)),
      field("payerZip", "Payer Postal Zone/ZIP Code", formExt.payerZip ?? ""),
      field("payerCountry", "Payer Country/Region", countryCeac(formExt.payerCountry)),
    ],
    companions: [
      field("othersQ", "Are there other persons traveling with you?", yesNo(form.otherPeopleTravelingConfirmation)),
      ...companions.flatMap((item, index) => {
        const n = index + 1;
        return [
          field(`companion${n}Surname`, `Companion ${n} Surnames`, upper(item.lastName)),
          field(`companion${n}Given`, `Companion ${n} Given Names`, upper(item.firstName)),
          field(`companion${n}Relation`, `Companion ${n} Relationship to You`, relationshipCeac(item.relation)),
        ];
      }),
      field("groupQ", "Are you traveling as part of a group or organization?", yesNo(form.groupMemberConfirmation)),
      field("groupName", "Group Name", form.groupName ?? ""),
    ],
    previous: [
      field("beenQ", "Have you ever been in the U.S.?", yesNo(form.hasBeenOnUSAConfirmation)),
      ...usaTravel.flatMap((item, index) => {
        const n = index + 1;
        const len = visitLength(item);
        return [
          field(
            `visit${n}Date`,
            `Date Arrived ${n}`,
            displayDate(item.arriveDate),
            undefined,
            ceacDate(item.arriveDate),
          ),
          field(`visit${n}LengthNumber`, `Length of Stay ${n} - Number`, len.number),
          field(`visit${n}LengthUnit`, `Length of Stay ${n} - Unit`, len.unit),
        ];
      }),
      field("licenseQ", "Do you or did you ever hold a U.S. driver license?", yesNo(form.americanLicenseToDriveConfirmation)),
      field("licenseNumber", "Driver License Number", license?.licenseNumber ?? ""),
      field("licenseState", "State of Driver License", license?.state ?? ""),
      field("visaQ", "Have you ever been issued a U.S. visa?", yesNo(form.USAVisaConfirmation)),
      field("visaDate", "Date Visa Was Issued", displayDate(form.visaIssuingDate), undefined, ceacDate(form.visaIssuingDate)),
      field("visaNumber", "Visa Number", form.visaNumber ?? ""),
      field("stillHaveVisaQ", "Is this visa still valid / do you still have this visa?", yesNo(form.alreadyHaveVisa)),
      field("newVisaQ", "Are you applying in the same country/location where the visa above was issued?", yesNo(form.newVisaConfirmation)),
      field("sameType", "Are you applying for the same type of visa?", yesNo(form.sameVisaTypeConfirmation)),
      field("sameCountry", "Are you applying in the same country/location where the visa above was issued, and is that country/location your principal residence?", yesNo(form.sameCountryResidenceConfirmation)),
      field("tenPrint", "Have you been ten-printed?", yesNo(form.fingerprintsProvidedConfirmation)),
      field("lostVisaQ", "Has your U.S. visa ever been lost or stolen?", yesNo(form.lostVisaConfirmation)),
      field("lostVisa", "Explain Lost/Stolen Visa", form.lostVisaDetails ?? ""),
      field("canceledQ", "Has your U.S. visa ever been cancelled or revoked?", yesNo(form.canceledVisaConfirmation)),
      field("canceled", "Explain Cancelled/Revoked Visa", form.canceledVisaDetails ?? ""),
      field("deniedQ", "Have you ever been refused a U.S. visa, or been refused admission to the United States, or withdrawn your application for admission at the port of entry?", yesNo(form.deniedVisaConfirmation)),
      field("denied", "Explain Refusal", form.deniedVisaDetails ?? ""),
      field("consularPost", "Consular Post", form.consularPost ?? ""),
      field("deniedVisaType", "Type of Visa Denied", form.deniedVisaType ?? ""),
      field("estaQ", "Have you ever been denied travel authorization through ESTA?", yesNo(form.ESTAVisaDeniedConfirmation)),
      field("petitionQ", "Has anyone ever filed an immigrant petition on your behalf with the United States Citizenship and Immigration Services?", yesNo(form.immigrationRequestByAnotherPersonConfirmation)),
      field("petition", "Explain Immigrant Petition", form.immigrationRequestByAnotherPersonDetails ?? ""),
    ],
    uscontact: [
      field("hasContact", "Do you have a U.S. point of contact?", yesNo(form.hasUSAOrganizationOrResident)),
      field("contactSurname", "Contact Person Surnames", upper(contactPersonLast)),
      field("contactGiven", "Contact Person Given Names", upper(contactPersonFirst)),
      field("contactOrg", "Organization Name", contactOrgName),
      field("contactRel", "Relationship to You", relationshipCeac(form.organizationOrUSAResidentRelation)),
      field("contactAddress", "Street Address (Line 1)", form.organizationOrUSAResidentAddress ?? ""),
      field("contactZip", "ZIP Code", form.organizationOrUSAResidentZipCode ?? ""),
      field("contactCity", "City", upper(form.organizationOrUSAResidentCity)),
      field("contactState", "State", form.organizationOrUSAResidentState ?? ""),
      field("contactTel", "Phone Number", form.organizationOrUSAResidentTel ?? ""),
      field("contactEmail", "Email Address", form.organizationOrUSAResidentEmail ?? ""),
    ],
    family: [
      field("fatherSurname", "Father Surnames", upper(parentParts(form, "father").lastName)),
      field("fatherGiven", "Father Given Names", upper(parentParts(form, "father").firstName)),
      field("fatherDob", "Father Date of Birth", displayDate(form.fatherBirthdate), undefined, ceacDate(form.fatherBirthdate)),
      field("fatherUsa", "Is your father in the U.S.?", yesNo(form.fatherLiveInTheUSAConfirmation)),
      field("fatherStatus", "Father Status", usStatusCeac(form.fatherUSASituation)),
      field("motherSurname", "Mother Surnames", upper(parentParts(form, "mother").lastName)),
      field("motherGiven", "Mother Given Names", upper(parentParts(form, "mother").firstName)),
      field("motherDob", "Mother Date of Birth", displayDate(form.motherBirthdate), undefined, ceacDate(form.motherBirthdate)),
      field("motherUsa", "Is your mother in the U.S.?", yesNo(form.motherLiveInTheUSAConfirmation)),
      field("motherStatus", "Mother Status", usStatusCeac(form.motherUSASituation)),
      field("relativesQ", "Do you have any immediate relatives, not including parents, in the U.S.?", yesNo(form.familyLivingInTheUSAConfirmation)),
      ...familyUsa.flatMap((item, index) => {
        const n = index + 1;
        const parts = relativeParts(item);
        return [
          field(`relative${n}Surname`, `Relative ${n} Surnames`, upper(parts.lastName)),
          field(`relative${n}Given`, `Relative ${n} Given Names`, upper(parts.firstName)),
          field(`relative${n}Relation`, `Relative ${n} Relationship`, relationshipCeac(item.relation)),
          field(`relative${n}Status`, `Relative ${n} Status`, usStatusCeac(item.situation)),
        ];
      }),
      field("spouseSurname", "Spouse Surnames", upper(partner.lastName)),
      field("spouseGiven", "Spouse Given Names", upper(partner.firstName)),
      field("spouseDob", "Spouse Date of Birth", displayDate(form.partnerBirthdate), undefined, ceacDate(form.partnerBirthdate)),
      field("spouseNat", "Spouse Nationality", countryCeac(form.partnerNationality)),
      field("spouseCity", "Spouse City of Birth", upper(form.partnerCity)),
      field("spouseState", "Spouse State/Province of Birth", upper(form.partnerState)),
      field("spouseCountry", "Spouse Country/Region of Birth", countryCeac(form.partnerCountry)),
      field("unionDate", "Date of Marriage", displayDate(form.unionDate), undefined, ceacDate(form.unionDate)),
      field("divorceDate", "Date Marriage Ended", displayDate(form.divorceDate), undefined, ceacDate(form.divorceDate)),
    ],
    work: [
      field("occupation", "Primary Occupation", occupationCeac(form.occupation)),
      field("employer", "Present Employer or School Name", upper(form.companyOrBossName)),
      field("employerStreet1", "Employer Street Address (Line 1)", upper(form.companyAddress)),
      field("employerCity", "Employer City", upper(form.companyCity)),
      field("employerState", "Employer State/Province", upper(form.companyState)),
      field("employerPostal", "Employer Postal Zone/ZIP Code", form.companyCep ?? ""),
      field("employerCountry", "Employer Country/Region", countryCeac(form.companyCountry)),
      field("employerTel", "Employer Phone Number", form.companyTel ?? ""),
      field("jobTitle", "Job Title", form.office ?? ""),
      field("startDate", "Date of Arrival / Start Date", displayDate(form.admissionDate), undefined, ceacDate(form.admissionDate)),
      field("retireeDate", "Date of Retirement", displayDate(form.retireeDate), undefined, ceacDate(form.retireeDate)),
      field("salary", "Monthly Salary in Local Currency (if employed)", form.monthlySalary ?? ""),
      field("duties", "Describe Your Duties", form.jobDetails ?? ""),
      field("prevQ", "Were you previously employed?", yesNo(form.previousJobConfirmation)),
      ...previousJobs.flatMap((job, index) => {
        const n = index + 1;
        const supervisor = supervisorParts(job);
        return [
          field(`prevJob${n}Employer`, `Previous Employer ${n} Name`, upper(job.companyName)),
          field(`prevJob${n}Street1`, `Previous Employer ${n} Street Address`, upper(job.companyAddress)),
          field(`prevJob${n}City`, `Previous Employer ${n} City`, upper(job.companyCity)),
          field(`prevJob${n}State`, `Previous Employer ${n} State/Province`, upper(job.companyState)),
          field(`prevJob${n}Postal`, `Previous Employer ${n} Postal/ZIP`, job.companyCep ?? ""),
          field(`prevJob${n}Country`, `Previous Employer ${n} Country/Region`, countryCeac(job.companyCountry)),
          field(`prevJob${n}Tel`, `Previous Employer ${n} Phone`, job.companyTel ?? ""),
          field(`prevJob${n}Title`, `Previous Job Title ${n}`, job.office ?? ""),
          field(`prevJob${n}SupervisorSurname`, `Supervisor ${n} Surnames`, upper(supervisor.lastName)),
          field(`prevJob${n}SupervisorGiven`, `Supervisor ${n} Given Names`, upper(supervisor.firstName)),
          field(
            `prevJob${n}From`,
            `Previous Employment ${n} From`,
            displayDate(job.admissionDate),
            undefined,
            ceacDate(job.admissionDate),
          ),
          field(
            `prevJob${n}To`,
            `Previous Employment ${n} To`,
            displayDate(job.resignationDate),
            undefined,
            ceacDate(job.resignationDate),
          ),
          field(`prevJob${n}Duties`, `Previous Duties ${n}`, job.jobDescription ?? ""),
        ];
      }),
      ...courses.flatMap((course, index) => {
        const n = index + 1;
        return [
          field(`education${n}School`, `School Name ${n}`, upper(course.institutionName)),
          field(`education${n}Street1`, `School Street Address ${n}`, upper(course.address)),
          field(`education${n}City`, `School City ${n}`, upper(course.city)),
          field(`education${n}State`, `School State/Province ${n}`, upper(course.state)),
          field(`education${n}Postal`, `School Postal/ZIP ${n}`, course.cep ?? ""),
          field(`education${n}Country`, `School Country/Region ${n}`, countryCeac(course.country)),
          field(`education${n}Course`, `Course of Study ${n}`, course.courseName ?? ""),
          field(
            `education${n}From`,
            `Education ${n} From`,
            displayDate(course.initialDate),
            undefined,
            ceacDate(course.initialDate),
          ),
          field(
            `education${n}To`,
            `Education ${n} To`,
            displayDate(course.finishDate),
            undefined,
            ceacDate(course.finishDate),
          ),
        ];
      }),
      field("tribeQ", "Do you belong to a clan or tribe?", yesNo(form.tribeParticipateConfirmation)),
      field("tribeName", "Clan or Tribe Name", upper(formExt.tribeName)),
      ...languages.map((lang, index) =>
        field(`language${index + 1}`, `Language Name ${index + 1}`, lang),
      ),
      field("travelQ", "Have you traveled to any countries/regions within the last five years?", yesNo(form.fiveYearsOtherCountryTravelsConfirmation)),
      ...travels.map((country, index) =>
        field(`travelCountry${index + 1}`, `Country/Region Visited ${index + 1}`, countryCeac(country)),
      ),
      field("orgQ", "Have you belonged to, contributed to, or worked for any professional, social, or charitable organization?", yesNo(form.socialOrganizationConfirmation)),
      ...orgs.map((org, index) =>
        field(`org${index + 1}`, `Organization Name ${index + 1}`, org),
      ),
      field("weaponQ", "Do you have any specialized skills or training, including firearms, explosives, nuclear, biological, or chemical experience?", yesNo(form.weaponTrainingConfirmation)),
      field("weapon", "Explain Specialized Skills/Training", form.weaponTrainingDetails ?? ""),
      field("militaryQ", "Have you ever served in the military?", yesNo(form.militaryServiceConfirmation)),
      field("militaryCountry", "Military Country/Region", countryCeac(form.militaryServiceCountry)),
      field("militaryBranch", "Branch of Service", form.militaryServiceLocal ?? ""),
      field("militaryRank", "Rank/Position", form.militaryServicePatent ?? ""),
      field("militarySpec", "Military Specialty", form.militaryServiceSpecialty ?? ""),
      field("militaryStart", "Date of Service From", displayDate(form.militaryServiceStartDate), undefined, ceacDate(form.militaryServiceStartDate)),
      field("militaryEnd", "Date of Service To", displayDate(form.militaryServiceEndDate), undefined, ceacDate(form.militaryServiceEndDate)),
      field("insurgentQ", "Have you ever served in, been a member of, or been associated with a paramilitary unit, vigilante unit, rebel group, guerrilla group, or organization engaged in armed conflict?", yesNo(form.insurgencyOrganizationConfirmation)),
      field("insurgent", "Explain Paramilitary/Insurgent Association", form.insurgencyOrganizationDetails ?? ""),
    ],
    security: [
      field("diseaseQ", "Communicable disease?", yesNo(form.contagiousDiseaseConfirmation)),
      field("disease", "Disease explanation", form.contagiousDiseaseConfirmationDetails ?? ""),
      field("mentalQ", "Physical or mental disorder?", yesNo(form.phisicalMentalProblemConfirmation)),
      field("mental", "Disorder explanation", form.phisicalMentalProblemConfirmationDetails ?? ""),
      field("crimeQ", "Arrested or convicted?", yesNo(form.crimeConfirmation)),
      field("crime", "Crime explanation", form.crimeConfirmationDetails ?? ""),
      field("drugsQ", "Controlled substance problem?", yesNo(form.drugsProblemConfirmation)),
      field("drugs", "Drugs explanation", form.drugsProblemConfirmationDetails ?? ""),
      field("lawQ", "Violated a law?", yesNo(form.lawViolateConfirmation)),
      field("law", "Law explanation", form.lawViolateConfirmationDetails ?? ""),
      field("prostitutionQ", "Prostitution?", yesNo(form.prostitutionConfirmation)),
      field("prostitution", "Prostitution explanation", form.prostitutionConfirmationDetails ?? ""),
      field("laundryQ", "Money laundering?", yesNo(form.moneyLaundryConfirmation)),
      field("laundry", "Money laundering explanation", form.moneyLaundryConfirmationDetails ?? ""),
      field("trafficQ", "Human trafficking?", yesNo(form.peopleTrafficConfirmation)),
      field("traffic", "Trafficking explanation", form.peopleTrafficConfirmationDetails ?? ""),
      field("spyQ", "Espionage / illegal activity?", yesNo(form.spyConfirmation)),
      field("spy", "Espionage explanation", form.spyConfirmationDetails ?? ""),
      field("terrorQ", "Terrorist activity?", yesNo(form.terrorismConfirmation)),
      field("terror", "Terror explanation", form.terrorismConfirmationDetails ?? ""),
      field("genocideQ", "Genocide?", yesNo(form.genocideConfirmation)),
      field("genocide", "Genocide explanation", form.genocideConfirmationDetails ?? ""),
      field("tortureQ", "Torture?", yesNo(form.tortureConfirmation)),
      field("torture", "Torture explanation", form.tortureConfirmationDetails ?? ""),
      field("fraudQ", "Visa fraud?", yesNo(form.visaFraudConfirmation)),
      field("fraud", "Visa fraud explanation", form.visaFraudConfirmationDetails ?? ""),
      field("deportedQ", "Removed / deported?", yesNo(form.deportedConfirmation)),
      field("deported", "Deportation explanation", form.deportedConfirmationDetails ?? ""),
      field("helpTrafficQ", "Aided human trafficking?", yesNo(form.helpPeopleTrafficConfirmation)),
      field("helpTraffic", "Trafficking aid explanation", form.helpPeopleTrafficConfirmationDetails ?? ""),
      field("parentTrafficQ", "Parent/spouse aided trafficking?", yesNo(form.parentPeopleTrafficConfirmation)),
      field("parentTraffic", "Parent trafficking explanation", form.parentPeopleTrafficConfirmationDetails ?? ""),
      field("financialQ", "Received financial assistance for terrorism?", yesNo(form.financialAssistanceConfirmation)),
      field("financial", "Financial assistance explanation", form.financialAssistanceConfirmationDetails ?? ""),
      field("terrorMemberQ", "Member of terrorist organization?", yesNo(form.terrorismMemberConfirmation)),
      field("terrorMember", "Terrorism member explanation", form.terrorismMemberConfirmationDetails ?? ""),
      field("parentTerrorQ", "Parent/spouse in terrorist organization?", yesNo(form.parentTerrorismConfirmation)),
      field("parentTerror", "Parent terrorism explanation", form.parentTerrorismConfirmationDetails ?? ""),
      field("assassinQ", "Committed assassination?", yesNo(form.assassinConfirmation)),
      field("assassin", "Assassination explanation", form.assassinConfirmationDetails ?? ""),
      field("childSoldierQ", "Recruited child soldiers?", yesNo(form.childSoldierConfirmation)),
      field("childSoldier", "Child soldier explanation", form.childSoldierConfirmationDetails ?? ""),
      field("religionQ", "Violated religious freedom?", yesNo(form.religionLibertyConfirmation)),
      field("religion", "Religious freedom explanation", form.religionLibertyConfirmationDetails ?? ""),
      field("abortQ", "Forced abortion or sterilization?", yesNo(form.abortConfirmation)),
      field("abort", "Abortion/sterilization explanation", form.abortConfirmationDetails ?? ""),
      field("transplantQ", "Coercive organ transplantation?", yesNo(form.coerciveTransplantConfirmation)),
      field("transplant", "Transplantation explanation", form.coerciveTransplantConfirmationDetails ?? ""),
      field("custodyQ", "Child custody violation?", yesNo(form.childCustodyConfirmation)),
      field("custody", "Custody violation explanation", form.childCustodyConfirmationDetails ?? ""),
      field("lawViolationQ", "Violated U.S. law while in U.S.?", yesNo(form.lawViolationConfirmation)),
      field("lawViolation", "U.S. law violation explanation", form.lawViolationConfirmationDetails ?? ""),
      field("avoidTaxQ", "Avoided U.S. taxes?", yesNo(form.avoidTaxConfirmation)),
      field("avoidTax", "Tax avoidance explanation", form.avoidTaxConfirmationDetails ?? ""),
    ],
  };
}

export function reviewStatusLabel(status?: string | null, statusForm?: StatusForm | null) {
  if (status === "returned" || (statusForm === StatusForm.filling && status === "returned")) {
    return "Devolvido";
  }
  if (status === "ready") return "Conferido";
  if (status === "filling") return "Preenchendo DS-160";
  if (statusForm === StatusForm.filled) return "Aguardando conferência";
  return "Em preenchimento";
}

export function isVisaProfile(category: Category) {
  return category === Category.american_visa;
}
