/**
 * Preenche campos da página atual do CEAC com o pacote enviado pelo admin.
 * v1.5.8 — gate por pageId; enums país/status/relação via painel.
 * Não avança páginas e não toca em captcha.
 */

if (window.__cpVistosCeacFillV15 && typeof window.__cpVistosRunFill === "function") {
  // já carregado neste frame
} else {
  window.__cpVistosCeacFillV15 = true;

  /** Fragmentos típicos de name/id do CEAC (ASP.NET). */
  const FIELD_ALIASES = {
    surnames: ["surname", "tbxsurname", "lastname", "familyname", "applsurname"],
    given: ["givenname", "tbxgiven", "given_name", "firstname", "applgiven"],
    native: ["nativealphabet", "fullname", "fullnamenative", "nafullname"],
    warName: ["warname", "telecodevalue", "otherwarname"],
    otherNamesQ: ["usedothernames", "everusedothername", "othernamesind", "aliasind"],
    telecode: ["telecodequestion", "telecodeind", "hastelcode"],
    telecodeName: ["telecodevalue", "telecodename", "warname", "otherwarname"],
    sex: ["sex", "gender", "rblsex", "ddlsex"],
    marital: ["marital", "ddlmarital"],
    dob: ["dateofbirth", "dob", "birthdate", "ddlbirth"],
    birthCity: ["cityofbirth", "birthcity", "pobcity"],
    birthState: ["stateofbirth", "birthstate", "pobstate", "provinceofbirth"],
    birthCountry: ["countryofbirth", "birthcountry", "pobcountry"],
    nationality: ["nationality", "origincountry", "countryoforigin"],
    otherNatQ: ["othernationality", "othernat"],
    otherNat: ["othernationalitycountry", "othernatcountry"],
    otherNatPass: ["othernationalitypassport", "othernatpassport"],
    otherResQ: ["permanentresident", "othercountryresident"],
    otherRes: ["othercountryofresidence", "otherresidence"],
    nationalId: ["nationalid", "identificationnumber", "nationalidentification"],
    ssn: ["socialsecurity", "ussocial", "ssn"],
    itin: ["taxpayer", "itin", "ustax"],
    street1: ["streetaddress1", "homeaddress1", "address1", "tbxstreet", "homestreet"],
    street2: ["streetaddress2", "homeaddress2", "address2", "homestreet2"],
    city: ["homecity", "tbxcity", "applcity"],
    state: ["homestate", "tbxstate", "applstate", "province"],
    postal: ["postal", "zipcode", "tbxzip", "zip"],
    country: ["homecountry", "addresscountry", "applcountry"],
    mailingQ: ["sameasmailing", "mailaddresssame", "mailingaddresssame"],
    mailingStreet1: ["mailingstreet1", "mailstreet1", "mailaddress1", "mailingaddress1"],
    mailingStreet2: ["mailingstreet2", "mailstreet2", "mailaddress2", "mailingaddress2"],
    mailingCity: ["mailingcity", "mailcity"],
    mailingState: ["mailingstate", "mailstate", "mailprovince"],
    mailingPostal: ["mailingpostal", "mailzip", "mailingzip"],
    mailingCountry: ["mailingcountry", "mailcountry"],
    primaryPhone: ["primaryphone", "homephone", "tbxphone", "cellphone"],
    secondaryPhone: ["secondaryphone", "otherphone"],
    workPhone: ["workphone", "businessphone"],
    email: ["email", "tbxemail", "emailaddress"],
    pptType: ["passporttype", "traveldocumenttype"],
    pptNumber: ["passportnumber", "tbxpassport", "pptnumber"],
    bookNumber: ["passportbook", "booknumber"],
    pptCountry: ["passportissued", "issuingcountry", "authorityissued"],
    pptCity: ["citywhereissued", "passportcity", "issuedcity"],
    pptState: ["statewhereissued", "passportstate", "issuedstate"],
    pptIssue: ["issuancedate", "issuedate", "passportissue"],
    pptExpire: ["expirationdate", "expiredate", "passportexpir"],
    lostQ: ["lostorstolen", "passportlost"],
    purpose: ["purposeoftrip", "visaclass", "ddlpurpose"],
    plansQ: ["specifictravel", "travelplans"],
    arriveDate: ["dateofarrival", "intendedarrival", "arrivaldate"],
    arriveCity: ["arrivalcity", "arrivecity"],
    departDate: ["dateofdeparture", "intendeddeparture", "departuredate"],
    lengthNumber: ["lengthofstay", "intendedlength", "numlength"],
    lengthUnit: ["lengthofstayunit", "stayunit", "ddllength"],
    stayAddress: ["usstreet", "usaddress", "addressintheus"],
    stayCity: ["uscity", "cityintheus"],
    stayState: ["usstate", "stateintheus"],
    stayZip: ["uszip", "zipintheus"],
    payer: ["paying", "whopays", "personpaying", "whospaying"],
    payerSurname: ["payersurname", "payingsurname", "personpayingsurname"],
    payerGiven: ["payergiven", "payinggiven", "personpayinggiven"],
    payerOrg: ["payingcompany", "payerorganization", "companypaying"],
    payerTel: ["payerphone", "payingphone", "personpayingphone"],
    payerEmail: ["payeremail", "payingemail"],
    payerRelation: ["payerrelationship", "payingrelationship"],
    payerStreet1: ["payerstreet", "payingaddress", "personpayingaddress"],
    payerCity: ["payercity", "payingcity"],
    payerState: ["payerstate", "payingstate"],
    payerZip: ["payerzip", "payingzip", "payerpostal"],
    payerCountry: ["payercountry", "payingcountry"],
    othersQ: ["travelingwith", "otherpersonstraveling", "companions"],
    groupQ: ["partofgroup", "groupororganization"],
    groupName: ["groupname"],
    fatherGiven: ["fathersgiven", "fathergiven", "fatherfirstname"],
    fatherSurname: ["fatherssurname", "fathersurname", "fatherlastname"],
    motherGiven: ["mothersgiven", "mothergiven", "motherfirstname"],
    motherSurname: ["motherssurname", "mothersurname", "motherlastname"],
    spouseSurname: ["spousesurname", "spouselastname", "partnersurname"],
    spouseGiven: ["spousegiven", "spousefirstname", "partnergiven"],
    contactSurname: ["contactsurname", "uscontactsurname", "pocsurname"],
    contactGiven: ["contactgiven", "uscontactgiven", "pocgiven"],
    contactOrg: ["contactorganization", "organizationname", "pocorganization"],
    contactRel: ["contactrelationship", "pocrelationship"],
    contactAddress: ["contactstreet", "uscontactaddress", "pocaddress"],
    contactZip: ["contactzip", "uscontactzip", "poczip"],
    contactCity: ["contactcity", "uscontactcity", "poccity"],
    contactState: ["contactstate", "uscontactstate", "pocstate"],
    contactTel: ["contactphone", "uscontactphone", "pocphone"],
    contactEmail: ["contactemail", "uscontactemail", "pocemail"],
    beenQ: ["beenintheus", "everbeeninus", "previousustravel"],
    licenseQ: ["driverlicense", "usdriver", "heldlicense"],
    licenseNumber: ["licensenumber", "driverlicensenumber", "dlnumber"],
    licenseState: ["licensestate", "driverlicensestate", "dlstate"],
    visaQ: ["issuedusvisa", "everissuedvisa"],
    visaNumber: ["visanumber"],
    stillHaveVisaQ: ["stillhavevisa", "possessvisa", "visastillvalid"],
    newVisaQ: ["samecountrylocation", "newvisasamecountry", "applyingfromsame"],
    consularPost: ["consularpost", "postwherevisa", "embassywhere"],
    deniedVisaType: ["deniedvisatype", "visatyperefused", "typeofvisadenied"],
    occupation: ["primaryoccupation", "ddloccupation", "occupation"],
    employer: ["employername", "presentemployer", "schoolname"],
    employerStreet1: ["employerstreet", "employeraddress1", "workstreet"],
    employerCity: ["employercity", "workcity"],
    employerState: ["employerstate", "workstate"],
    employerPostal: ["employerzip", "employerpostal", "workzip"],
    employerCountry: ["employercountry", "workcountry"],
    employerTel: ["employerphone", "workphoneemployer"],
    jobTitle: ["jobtitle", "presentjobtitle"],
    startDate: ["dateemployed", "employmentstartdate", "startdate"],
    retireeDate: ["retirementdate", "retiredate", "dateofretirement"],
    salary: ["monthlysalary", "salary"],
    duties: ["describe duties", "jobduties", "duties"],
    prevQ: ["previouslyemployed", "prioremployment"],
    tribeQ: ["clanortribe", "belongtoclan", "tribe"],
    tribeName: ["clanname", "tribename"],
    weaponQ: ["specializedskills", "firearmstraining"],
    militaryQ: ["servedmilitary", "militaryservice"],
    insurgentQ: ["paramilitary", "rebelgroup", "insurgent"],
    helpTrafficQ: ["aidedtrafficking", "helptrafficking", "traffickingaid"],
    parentTrafficQ: ["parenttrafficking", "spousetrafficking"],
    financialQ: ["financialassistance", "terrorismfinancial"],
    terrorMemberQ: ["terroristmember", "memberterroristorg"],
    parentTerrorQ: ["parentterrorism", "spouseterrorism"],
    assassinQ: ["assassination", "committedassassination"],
    childSoldierQ: ["childsoldier", "recruitedchild"],
    religionQ: ["religiousfreedom", "religionliberty"],
    abortQ: ["forcedabortion", "sterilization"],
    transplantQ: ["organtransplant", "coercivetransplant"],
    custodyQ: ["childcustody", "custodyviolation"],
    lawViolationQ: ["violateduslaw", "lawviolationinus"],
    avoidTaxQ: ["avoidtax", "taxavoidance", "avoidedtaxes"],
    diseaseQ: ["communicabledisease", "disease"],
    mentalQ: ["mentaldisorder", "physicaldisorder"],
    crimeQ: ["arrested", "convicted"],
    drugsQ: ["controlledsubstance", "drugs"],
    lawQ: ["violatedlaw", "lawviolate"],
    prostitutionQ: ["prostitution"],
    laundryQ: ["moneylaundering"],
    trafficQ: ["humantrafficking", "trafficking"],
    spyQ: ["espionage", "illegalactivity"],
    terrorQ: ["terroristactivity", "terrorism"],
    genocideQ: ["genocide"],
    tortureQ: ["torture"],
    fraudQ: ["visafraud", "immigrationfraud"],
    deportedQ: ["removed", "deported"],
    // Padrões dinâmicos (otherName1Surname → otherNameNSurname)
    otherNameNSurname: ["othersurname", "aliassurname", "otherlastname"],
    otherNameNGiven: ["othergiven", "aliasgiven", "otherfirstname"],
    visitNDate: ["datearrived", "arrivaldate", "arrivedate"],
    visitNLengthNumber: ["lengthofstay", "staylength"],
    visitNLengthUnit: ["lengthunit", "stayunit"],
    companionNSurname: ["companionsurname", "travelsurname"],
    companionNGiven: ["companiongiven", "travelgiven"],
    companionNRelation: ["companionrelationship", "travelrelationship"],
    relativeNSurname: ["relativesurname", "immediaterelativesurname"],
    relativeNGiven: ["relativegiven", "immediaterelativegiven"],
    relativeNRelation: ["relativerelationship"],
    relativeNStatus: ["relativestatus", "immigrationstatus"],
    prevJobNEmployer: ["employername", "previousemployer"],
    prevJobNStreet1: ["employerstreet", "employeraddress"],
    prevJobNCity: ["employercity"],
    prevJobNState: ["employerstate"],
    prevJobNPostal: ["employerzip", "employerpostal"],
    prevJobNCountry: ["employercountry"],
    prevJobNTel: ["employerphone"],
    prevJobNTitle: ["jobtitle"],
    prevJobNSupervisorSurname: ["supervisorsurname", "supervisorlastname"],
    prevJobNSupervisorGiven: ["supervisorgiven", "supervisorfirstname"],
    prevJobNFrom: ["employfrom", "datefrom"],
    prevJobNTo: ["employto", "dateto"],
    prevJobNDuties: ["duties", "jobduties"],
    educationNSchool: ["schoolname", "institutionname"],
    educationNStreet1: ["schoolstreet", "schooladdress"],
    educationNCity: ["schoolcity"],
    educationNState: ["schoolstate"],
    educationNPostal: ["schoolzip", "schoolpostal"],
    educationNCountry: ["schoolcountry"],
    educationNCourse: ["courseofstudy", "coursename"],
    educationNFrom: ["attendancefrom", "datefrom"],
    educationNTo: ["attendanceto", "dateto"],
    languageN: ["languagename", "language"],
    travelCountryN: ["countryvisited", "travelcountry"],
    orgN: ["organizationname", "orgname"],
    otherPhoneN: ["additionalphone", "otherphone"],
    socialPlatformN: ["socialmediaprovider", "platform"],
    socialIdN: ["socialmediaidentifier", "socialhandle"],
  };

  const VALUE_MAP = {
    casado: "married",
    "casado(a)": "married",
    casada: "married",
    married: "married",
    solteiro: "single",
    "solteiro(a)": "single",
    solteira: "single",
    single: "single",
    divorciado: "divorced",
    "divorciado(a)": "divorced",
    divorciada: "divorced",
    divorced: "divorced",
    viuvo: "widowed",
    "viuavo(a)": "widowed",
    "viuvo(a)": "widowed",
    viuva: "widowed",
    widowed: "widowed",
    separado: "separated",
    "separado(a)": "separated",
    separated: "separated",
    uniao: "common law marriage",
    "uniao estavel": "common law marriage",
    "common law marriage": "common law marriage",
    "civil union/domestic partnership": "civil union/domestic partnership",
    parceiro: "civil union/domestic partnership",
    domestico: "civil union/domestic partnership",
    masculino: "male",
    feminino: "female",
    sim: "yes",
    nao: "no",
    male: "male",
    female: "female",
    yes: "yes",
    no: "no",
    "eu mesmo": "self",
    self: "self",
    "outra pessoa": "other person",
    "other person": "other person",
    empregador: "present employer",
    "present employer": "present employer",
    "outra empresa": "other company",
    "other company": "other company",
    "dia(s)": "day(s)",
    "day(s)": "day(s)",
    "semana(s)": "week(s)",
    "week(s)": "week(s)",
    "mes(es)": "month(s)",
    "mês(es)": "month(s)",
    "month(s)": "month(s)",
    "ano(s)": "year(s)",
    "year(s)": "year(s)",
    business: "business",
    employed: "employed",
    "self employed": "self employed",
    student: "student",
    "not employed": "not employed",
    retired: "retired",
    other: "other",
    "u s citizen": "u.s. citizen",
    "us citizen": "u.s. citizen",
    "u s legal permanent resident lpr": "u.s. legal permanent resident (lpr)",
    nonimmigrant: "nonimmigrant",
    "other i don t know": "other/i don't know",
    spouse: "spouse",
    sibling: "sibling",
    child: "child",
    "fiance fiancee": "fiancé/fiancée",
    parent: "parent",
    friend: "friend",
    "business associate": "business associate",
    "other relative": "other relative",
    brazil: "brazil",
    "united states of america": "united states of america",
  };

  function normalize(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function isDnaRaw(value) {
    const key = normalize(value);
    return (
      key === "does not apply" ||
      key === "dna" ||
      key === "n a" ||
      key === "na" ||
      key === "n/a"
    );
  }

  function normalizeValue(value) {
    const raw = String(value || "").trim();
    if (isDnaRaw(raw)) {
      return "Does Not Apply";
    }
    const key = normalize(raw);
    if (VALUE_MAP[key]) {
      return VALUE_MAP[key];
    }
    // Match por inclusão só com chaves longas o bastante para evitar
    // "does not apply".includes("no") → "no".
    for (const [from, to] of Object.entries(VALUE_MAP)) {
      if (from.length < 3) {
        continue;
      }
      if (key.includes(from)) {
        return to;
      }
    }
    return raw;
  }

  function isVisible(el) {
    if (!(el instanceof HTMLElement)) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function controlKey(el) {
    return `${el.tagName}:${el.name || ""}:${el.id || ""}:${el.type || ""}`;
  }

  function labelTextFor(el) {
    const parts = [];

    if (el.id) {
      try {
        const byFor = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (byFor) {
          parts.push(byFor.textContent || "");
        }
      } catch {
        // ignore invalid id
      }
    }

    const wrapLabel = el.closest("label");
    if (wrapLabel) {
      parts.push(wrapLabel.textContent || "");
    }

    const td = el.closest("td, th");
    if (td) {
      const prev = td.previousElementSibling;
      if (prev) {
        parts.push(prev.textContent || "");
      }
      const row = td.parentElement;
      if (row) {
        const firstCell = row.querySelector("td, th");
        if (firstCell && firstCell !== td) {
          parts.push(firstCell.textContent || "");
        }
      }
      // CEAC frequentemente coloca o rótulo na linha acima / célula à esquerda
      const table = td.closest("table");
      if (table) {
        const legend = td.closest("tr")?.querySelector(".label, .sublabel, span");
        if (legend) {
          parts.push(legend.textContent || "");
        }
      }
    }

    const aria = el.getAttribute("aria-label") || el.getAttribute("title") || "";
    if (aria) {
      parts.push(aria);
    }

    const name = el.getAttribute("name") || el.id || "";
    if (name) {
      parts.push(name.replace(/[_$]+/g, " "));
    }

    return normalize(parts.join(" "));
  }

  function nameIdBlob(el) {
    return normalize(`${el.name || ""} ${el.id || ""}`);
  }

  function setNativeValue(el, value) {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor?.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
  }

  function scoreMatch(haystack, needle) {
    if (!haystack || !needle) {
      return 0;
    }
    if (haystack === needle) {
      return 100;
    }
    if (haystack.includes(needle) || needle.includes(haystack)) {
      return 85;
    }
    const needleParts = needle.split(" ").filter((part) => part.length > 2);
    if (!needleParts.length) {
      return 0;
    }
    const hits = needleParts.filter((part) => haystack.includes(part)).length;
    return Math.round((hits / needleParts.length) * 70);
  }

  function resolveAliasKey(fieldId) {
    const id = String(fieldId || "");
    if (FIELD_ALIASES[id]) {
      return id;
    }
    const withN = id.replace(/\d+/g, "N");
    if (FIELD_ALIASES[withN]) {
      return withN;
    }
    const noNum = id.replace(/\d+/g, "");
    if (FIELD_ALIASES[noNum]) {
      return noNum;
    }
    return id;
  }

  function aliasScore(el, fieldId) {
    const aliases = FIELD_ALIASES[resolveAliasKey(fieldId)];
    if (!aliases?.length) {
      return 0;
    }
    const blob = nameIdBlob(el);
    let best = 0;
    for (const alias of aliases) {
      const a = normalize(alias);
      if (!a) {
        continue;
      }
      if (blob.includes(a.replace(/\s/g, "")) || blob.includes(a)) {
        best = Math.max(best, 95);
      } else {
        best = Math.max(best, scoreMatch(blob, a));
      }
    }
    return best;
  }

  function collectControls() {
    return Array.from(document.querySelectorAll("input, select, textarea")).filter((el) => {
      if (
        !(
          el instanceof HTMLInputElement ||
          el instanceof HTMLSelectElement ||
          el instanceof HTMLTextAreaElement
        )
      ) {
        return false;
      }
      if (!isVisible(el)) {
        return false;
      }
      if (el instanceof HTMLInputElement) {
        const type = (el.type || "text").toLowerCase();
        if (["hidden", "submit", "button", "image", "file", "reset"].includes(type)) {
          return false;
        }
      }
      if (el.disabled || el.readOnly) {
        return false;
      }
      return true;
    });
  }

  function fillSelect(select, value) {
    const wanted = normalize(normalizeValue(value));
    let best = null;
    let bestScore = 0;

    for (const option of Array.from(select.options)) {
      const text = normalize(option.textContent || "");
      const val = normalize(option.value || "");
      const score = Math.max(
        scoreMatch(text, wanted),
        scoreMatch(val, wanted),
        text.startsWith(wanted) || wanted.startsWith(text) ? 75 : 0,
      );
      if (score > bestScore) {
        bestScore = score;
        best = option;
      }
    }

    if (!best || bestScore < 35) {
      return false;
    }

    select.value = best.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function fillDoesNotApplyNear(controls, used, targetEl, value) {
    if (!isDnaRaw(value) && normalize(normalizeValue(value)) !== "does not apply") {
      return false;
    }
    // Nunca marcar DNA sem um controle-alvo na mesma linha/tabela.
    if (!targetEl) {
      return false;
    }

    const pool = controls.filter((el) => {
      if (used.has(controlKey(el))) {
        return false;
      }
      if (!(el instanceof HTMLInputElement)) {
        return false;
      }
      if (el.type !== "checkbox" && el.type !== "radio") {
        return false;
      }
      const meta = `${labelTextFor(el)} ${nameIdBlob(el)}`;
      return (
        meta.includes("does not apply") ||
        meta.includes("na ") ||
        meta.includes("dna") ||
        nameIdBlob(el).includes("na_") ||
        nameIdBlob(el).includes("doesnotapply")
      );
    });

    const row = targetEl.closest("tr") || targetEl.closest("div") || targetEl.parentElement;
    const pick = pool.find((el) => row && row.contains(el));
    if (!pick) {
      return false;
    }

    pick.checked = true;
    pick.dispatchEvent(new Event("click", { bubbles: true }));
    pick.dispatchEvent(new Event("change", { bubbles: true }));
    used.add(controlKey(pick));
    return true;
  }

  function fillRadioOrCheckbox(controls, used, labelNeedle, value, fieldId) {
    const wanted = normalize(normalizeValue(value));
    const yes = wanted === "yes" || wanted === "y";
    const no = wanted === "no" || wanted === "n";

    const candidates = controls.filter((el) => {
      if (used.has(controlKey(el))) {
        return false;
      }
      if (!(el instanceof HTMLInputElement)) {
        return false;
      }
      if (el.type !== "radio" && el.type !== "checkbox") {
        return false;
      }
      const alias = aliasScore(el, fieldId);
      const labelScore = scoreMatch(labelTextFor(el), labelNeedle);
      return Math.max(alias, labelScore) >= 35;
    });

    if (!candidates.length) {
      return false;
    }

    for (const el of candidates) {
      const around = normalize(
        `${labelTextFor(el)} ${el.value} ${el.getAttribute("aria-label") || ""} ${nameIdBlob(el)}`,
      );
      const matchYes =
        yes &&
        (around.includes("yes") ||
          el.value === "Y" ||
          el.value === "y" ||
          el.value === "1" ||
          around.endsWith(" y") ||
          around.includes(" true"));
      const matchNo =
        no &&
        (around.includes("no") ||
          el.value === "N" ||
          el.value === "n" ||
          el.value === "0" ||
          around.includes(" false"));
      const matchValue = scoreMatch(around, wanted) >= 50;

      if (matchYes || matchNo || matchValue) {
        el.checked = true;
        el.dispatchEvent(new Event("click", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        used.add(controlKey(el));
        return true;
      }
    }

    // Grupo Yes/No: se só há 2 radios no grupo, escolhe pelo value Y/N
    const byName = new Map();
    for (const el of candidates) {
      const key = el.name || el.id;
      if (!byName.has(key)) {
        byName.set(key, []);
      }
      byName.get(key).push(el);
    }
    for (const group of byName.values()) {
      if (group.length < 2) {
        continue;
      }
      const pick = group.find((el) => {
        const v = String(el.value || "").toUpperCase();
        if (yes) {
          return v === "Y" || v === "YES" || v === "TRUE" || v === "1";
        }
        if (no) {
          return v === "N" || v === "NO" || v === "FALSE" || v === "0";
        }
        return false;
      });
      if (pick) {
        pick.checked = true;
        pick.dispatchEvent(new Event("click", { bubbles: true }));
        pick.dispatchEvent(new Event("change", { bubbles: true }));
        used.add(controlKey(pick));
        return true;
      }
    }

    return false;
  }

  function tryFillDateParts(controls, used, value, labelNeedle, fieldId) {
    const match = String(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!match) {
      return false;
    }

    const [, mm, dd, yyyy] = match;
    const monthNames = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ];

    const related = controls.filter((el) => {
      if (used.has(controlKey(el))) {
        return false;
      }
      const alias = aliasScore(el, fieldId);
      const labelScore = scoreMatch(labelTextFor(el), labelNeedle);
      const meta = `${labelTextFor(el)} ${nameIdBlob(el)}`;
      const looksDate =
        meta.includes("month") ||
        meta.includes("day") ||
        meta.includes("year") ||
        meta.includes("dob") ||
        meta.includes("birth") ||
        meta.includes("issu") ||
        meta.includes("expir");
      return looksDate && Math.max(alias, labelScore) >= 20;
    });

    if (!related.length) {
      return false;
    }

    let filled = 0;
    for (const el of related) {
      const meta = `${labelTextFor(el)} ${nameIdBlob(el)}`;
      if (meta.includes("month") || meta.includes("mes") || meta.includes("ddlmonth")) {
        if (el instanceof HTMLSelectElement) {
          if (fillSelect(el, monthNames[Number(mm) - 1] || mm) || fillSelect(el, mm)) {
            used.add(controlKey(el));
            filled += 1;
          }
        } else {
          setNativeValue(el, mm.padStart(2, "0"));
          used.add(controlKey(el));
          filled += 1;
        }
      } else if (meta.includes("day") || meta.includes("dia") || meta.includes("ddlday")) {
        if (el instanceof HTMLSelectElement) {
          if (fillSelect(el, dd) || fillSelect(el, String(Number(dd)))) {
            used.add(controlKey(el));
            filled += 1;
          }
        } else {
          setNativeValue(el, dd.padStart(2, "0"));
          used.add(controlKey(el));
          filled += 1;
        }
      } else if (meta.includes("year") || meta.includes("ano") || meta.includes("ddlyear")) {
        if (el instanceof HTMLSelectElement) {
          if (fillSelect(el, yyyy)) {
            used.add(controlKey(el));
            filled += 1;
          }
        } else {
          setNativeValue(el, yyyy);
          used.add(controlKey(el));
          filled += 1;
        }
      }
    }

    return filled >= 2;
  }

  function fillOneField(controls, used, field) {
    const value = String(field.value || "").trim();
    if (!value || value === "—") {
      return { ok: false, reason: "vazio" };
    }

    const fieldId = String(field.id || "");
    const labelNeedle = normalize(`${field.label || ""} ${fieldId}`);
    const displayValue = normalizeValue(value);

    if (tryFillDateParts(controls, used, value, labelNeedle, fieldId)) {
      return { ok: true, reason: "data" };
    }

    if (fillRadioOrCheckbox(controls, used, labelNeedle, displayValue, fieldId)) {
      return { ok: true, reason: "radio" };
    }

    let best = null;
    let bestScore = 0;
    for (const el of controls) {
      if (used.has(controlKey(el))) {
        continue;
      }
      if (el instanceof HTMLInputElement && (el.type === "radio" || el.type === "checkbox")) {
        continue;
      }
      const score = Math.max(
        aliasScore(el, fieldId),
        scoreMatch(labelTextFor(el), labelNeedle),
      );
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (!best || bestScore < 35) {
      return { ok: false, reason: "sem match" };
    }

    // DNA apenas no controle matched (mesma linha) — nunca cego.
    if (fillDoesNotApplyNear(controls, used, best, value)) {
      return { ok: true, reason: "dna" };
    }

    if (best instanceof HTMLSelectElement) {
      const ok = fillSelect(best, displayValue);
      if (ok) {
        used.add(controlKey(best));
      }
      return ok ? { ok: true, reason: "select" } : { ok: false, reason: "opção" };
    }

    setNativeValue(best, value);
    used.add(controlKey(best));
    return { ok: true, reason: "texto" };
  }

  function showToast(message, ok) {
    const id = "cp-vistos-ceac-toast";
    document.getElementById(id)?.remove();
    const node = document.createElement("div");
    node.id = id;
    node.textContent = message;
    node.style.cssText = [
      "position:fixed",
      "z-index:2147483647",
      "right:16px",
      "bottom:16px",
      "max-width:360px",
      "padding:12px 14px",
      "border-radius:10px",
      "font:600 13px/1.35 Segoe UI,Arial,sans-serif",
      "box-shadow:0 8px 24px rgba(0,0,0,.25)",
      ok ? "background:#0b3a6e;color:#fff" : "background:#7f1d1d;color:#fff",
    ].join(";");
    document.documentElement.appendChild(node);
    setTimeout(() => node.remove(), 5000);
  }

  /**
   * Assinaturas por pageId: aliases que devem existir na tela CEAC aberta.
   * Se a tela não bater, aborta o fill (evita escrever City/Phone na página errada).
   */
  const PAGE_SIGNATURES = {
    personal1: ["surnames", "given", "dob", "marital", "sex"],
    personal2: ["nationality", "nationalId", "ssn", "itin"],
    travel: ["purpose", "arriveDate", "payer", "lengthNumber", "plansQ"],
    companions: ["othersQ", "groupQ", "groupName"],
    previous: ["beenQ", "visaQ", "licenseQ", "visaNumber"],
    address: ["street1", "primaryPhone", "email", "postal"],
    passport: ["pptNumber", "pptExpire", "bookNumber", "pptType"],
    uscontact: ["contactSurname", "contactGiven", "contactOrg", "contactTel"],
    family: ["fatherSurname", "motherSurname", "spouseSurname", "relativesQ"],
    work: ["occupation", "employer", "jobTitle", "tribeQ"],
    security: ["diseaseQ", "crimeQ", "terrorQ", "drugsQ"],
  };

  function pageSignatureScore(pageId, controls) {
    const keys = PAGE_SIGNATURES[pageId];
    if (!keys?.length) {
      return { hits: 0, need: 0 };
    }
    let hits = 0;
    for (const key of keys) {
      const aliases = FIELD_ALIASES[key] || [];
      const found = controls.some((el) => {
        const blob = nameIdBlob(el);
        const label = normalize(labelTextFor(el));
        if (aliases.some((a) => blob.includes(normalize(a).replace(/\s/g, "")) || label.includes(normalize(a)))) {
          return true;
        }
        return scoreMatch(label, normalize(key)) >= 50;
      });
      if (found) {
        hits += 1;
      }
    }
    return { hits, need: Math.min(2, keys.length) };
  }

  function runFill(message) {
    const fields = Array.isArray(message.fields) ? message.fields : [];
    const pageId = String(message.pageId || "");
    const controls = collectControls();
    const title = message.pageTitle ? ` (${message.pageTitle})` : "";

    if (pageId && PAGE_SIGNATURES[pageId]) {
      const { hits, need } = pageSignatureScore(pageId, controls);
      if (hits < need) {
        showToast(
          `CP Vistos: tela CEAC não corresponde a "${message.pageTitle || pageId}" (assinatura ${hits}/${need}). Abra a página certa e tente de novo.`,
          false,
        );
        return {
          ok: false,
          filled: 0,
          skipped: fields.length,
          details: [{ id: "_pageGate", ok: false, how: "wrong-page", hits, need, pageId }],
          controlCount: controls.length,
          wrongPage: true,
        };
      }
    }

    const used = new Set();
    let filled = 0;
    let skipped = 0;
    const details = [];

    for (const field of fields) {
      const result = fillOneField(controls, used, field);
      if (result.ok) {
        filled += 1;
        details.push({ id: field.id, ok: true, how: result.reason });
      } else {
        skipped += 1;
        details.push({ id: field.id, ok: false, how: result.reason });
      }
    }

    const ok = filled > 0;
    showToast(
      ok
        ? `CP Vistos: ${filled} campo(s) preenchido(s)${title}. ${skipped} sem correspondência.`
        : `CP Vistos: nenhum campo bateu com esta tela do CEAC${title}. Confira se está na página certa.`,
      ok,
    );

    return {
      ok,
      filled,
      skipped,
      details,
      controlCount: controls.length,
    };
  }

  window.__cpVistosRunFill = runFill;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "ceac-probe") {
      const controls = collectControls();
      sendResponse({
        ok: true,
        controlCount: controls.length,
        href: location.href,
      });
      return true;
    }

    if (message?.type !== "fill-ceac-fields") {
      return;
    }

    try {
      sendResponse(runFill(message));
    } catch (error) {
      sendResponse({
        ok: false,
        filled: 0,
        skipped: 0,
        error: error instanceof Error ? error.message : "Falha ao preencher",
      });
    }
    return true;
  });
}
