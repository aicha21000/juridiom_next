// Source unique et sécurisée de vérité pour la tarification officielle
// juridiom / traductionenarabe.fr - Aicha Salhi, Traductrice Assermentée

export type DocumentTypeId =
  | "acte_naissance"
  | "acte_mariage"
  | "acte_deces"
  | "casier"
  | "permis"
  | "capacite_permis"
  | "carte_identite"
  | "passeport"
  | "diplome"
  | "releve_notes"
  | "livret_famille"
  | "jugement_divorce"
  | "acte_divorce"
  | "attestation_administrative"
  | "certificat_residence"
  | "certificat_celibat"
  | "certificat_coutume"
  | "autre";

export interface DocumentTypeOption {
  id: DocumentTypeId;
  name: string;
  category: "civil" | "judiciaire" | "administratif" | "autre";
  description: string;
  icon: string;
  basePrice: number;
  isFlatRate?: boolean;
  flatPrice?: number;
}

export const DOCUMENT_TYPES: DocumentTypeOption[] = [
  {
    id: "acte_naissance",
    name: "Acte de naissance",
    category: "civil",
    description: "Copie intégrale ou extrait pour préfecture, nationalité, mariage",
    icon: "📜",
    basePrice: 30,
  },
  {
    id: "acte_mariage",
    name: "Acte de mariage",
    category: "civil",
    description: "Certificat de mariage, transcription et démarches familiales",
    icon: "💍",
    basePrice: 30,
  },
  {
    id: "acte_deces",
    name: "Acte de décès",
    category: "civil",
    description: "Certificat de décès pour successions, assurances et consulats",
    icon: "🕊️",
    basePrice: 30,
  },
  {
    id: "casier",
    name: "Casier judiciaire",
    category: "judiciaire",
    description: "Bulletin officiel pour titre de séjour, naturalisation ou emploi",
    icon: "🏛️",
    basePrice: 25,
    isFlatRate: true,
    flatPrice: 25,
  },
  {
    id: "permis",
    name: "Permis de conduire",
    category: "administratif",
    description: "Échange de permis étranger auprès de l'ANTS et des préfectures",
    icon: "🚗",
    basePrice: 35,
    isFlatRate: true,
    flatPrice: 35,
  },
  {
    id: "capacite_permis",
    name: "Capacité de permis de conduire",
    category: "administratif",
    description: "Attestation d'authenticité ou de capacité de permis de conduire (ANTS)",
    icon: "📋",
    basePrice: 30,
    isFlatRate: true,
    flatPrice: 30,
  },
  {
    id: "carte_identite",
    name: "Carte d'identité",
    category: "administratif",
    description: "Pièce d'identité nationale recto-verso pour dossiers administratifs",
    icon: "🪪",
    basePrice: 30,
  },
  {
    id: "passeport",
    name: "Passeport",
    category: "administratif",
    description: "Page d'identité du passeport pour visas, préfecture et banques",
    icon: "🛂",
    basePrice: 30,
  },
  {
    id: "diplome",
    name: "Diplôme",
    category: "administratif",
    description: "Baccalauréat, licence, master, équivalences et ordres professionnels",
    icon: "🎓",
    basePrice: 40,
  },
  {
    id: "releve_notes",
    name: "Relevé de notes",
    category: "administratif",
    description: "Relevés scolaires ou universitaires pour Campus France et universités",
    icon: "📊",
    basePrice: 45,
  },
  {
    id: "livret_famille",
    name: "Livret de famille",
    category: "civil",
    description: "Traduction officielle du livret de famille pour CAF, mairie ou consulat",
    icon: "👨‍👩‍👧‍👦",
    basePrice: 50,
  },
  {
    id: "jugement_divorce",
    name: "Jugement de divorce",
    category: "judiciaire",
    description: "Décision judiciaire, ordonnance, transcription de divorce",
    icon: "⚖️",
    basePrice: 25,
  },
  {
    id: "acte_divorce",
    name: "Acte de divorce",
    category: "civil",
    description: "Acte officiel de dissolution du mariage pour état civil ou consulat",
    icon: "📑",
    basePrice: 35,
  },
  {
    id: "attestation_administrative",
    name: "Attestation administrative",
    category: "administratif",
    description: "Attestation officielle délivrée par une administration ou autorité",
    icon: "📄",
    basePrice: 30,
  },
  {
    id: "certificat_residence",
    name: "Certificat de résidence",
    category: "administratif",
    description: "Justificatif officiel de domicile ou de résidence",
    icon: "🏠",
    basePrice: 35,
  },
  {
    id: "certificat_celibat",
    name: "Certificat de célibat",
    category: "civil",
    description: "Attestation de célibat ou de non-remariage pour dossier de mariage",
    icon: "📝",
    basePrice: 35,
  },
  {
    id: "certificat_coutume",
    name: "Certificat de coutume",
    category: "judiciaire",
    description: "Certificat de coutume pour mariage, succession ou démarches en mairie",
    icon: "📘",
    basePrice: 35,
  },
  {
    id: "autre",
    name: "Autre document",
    category: "autre",
    description: "Contrat, relevé bancaire, certificat médical ou autre pièce officielle",
    icon: "📁",
    basePrice: 30,
  },
];

export interface DeliveryOption {
  id: string;
  name: string;
  description: string;
  price: number;
}

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: "email", name: "Format Numérique (Email)", description: "PDF certifié haute définition avec sceau et signature", price: 0 },
  { id: "standard", name: "Courrier suivi à domicile", description: "Envoi postal en France métropolitaine (2-3 jours ouvrés)", price: 10 },
  { id: "priority", name: "Lettre recommandée / Prioritaire", description: "Remise contre signature avec suivi prioritaire", price: 15 },
  { id: "international", name: "Envoi postal international", description: "Europe, Maghreb et international", price: 20 },
  { id: "dhl", name: "Courrier Express DHL", description: "Livraison sécurisée express en 24h à 48h", price: 100 },
];

export interface LegalizationOption {
  id: string;
  name: string;
  description: string;
  price: number;
}

export const LEGALIZATION_OPTIONS: LegalizationOption[] = [
  { id: "none", name: "Aucune légalisation", description: "Pour les démarches administratives françaises courantes", price: 0 },
  { id: "mairie", name: "Certification matérielle en Mairie", description: "Attestation d'authenticité de la signature de la traductrice", price: 20 },
  { id: "chamberOfCommerce", name: "Chambre de Commerce (CCI)", description: "Pour documents commerciaux, d'entreprise et d'export", price: 50 },
  { id: "foreignAffairs", name: "Ministère des Affaires Étrangères", description: "Apostille ou légalisation officielle MEAE", price: 40 },
  { id: "consulate", name: "Consulat & Ambassade", description: "Démarches consulaires pour pays non signataires de La Haye", price: 80 },
];

export interface UrgencyOption {
  id: "standard" | "express";
  name: string;
  delayText: string;
  description: string;
  price: number;
}

export const URGENCY_OPTIONS: UrgencyOption[] = [
  { id: "standard", name: "Délai Standard", delayText: "24h à 48h ouvrées", description: "Traitement soigné et rigoureux", price: 0 },
  { id: "express", name: "Option Urgence Express", delayText: "< 12h / Jour même", description: "Prise en charge prioritaire immédiate", price: 15 },
];

export interface DocumentItemInput {
  id?: string;
  documentType?: string;
  numberOfPages?: number;
}

export interface DocumentItemBreakdown {
  id?: string;
  documentType: string;
  documentName: string;
  numberOfPages: number;
  isFlatRate: boolean;
  unitPricePerPage: number;
  standardGrossPrice: number;
  translationPrice: number;
  volumeDiscount: number;
}

export interface CalculationParams {
  items?: DocumentItemInput[];
  documentType?: string;
  numberOfPages?: number;
  numberOfDocuments?: number;
  deliveryMethod?: string;
  legalization?: string;
  urgency?: string;
}

export interface DetailedPriceBreakdown {
  items: DocumentItemBreakdown[];
  documentSummary: string;
  totalPages: number;
  documentType: string;
  documentName: string;
  numberOfPages: number;
  numberOfDocuments: number;
  isFlatRate: boolean;
  unitPricePerPage: number;
  standardGrossPrice: number;
  translationPrice: number;
  volumeDiscount: number;
  deliveryMethod: string;
  deliveryName: string;
  deliveryPrice: number;
  legalization: string;
  legalizationName: string;
  legalizationUnitPrice: number;
  legalizationPrice: number;
  urgency: "standard" | "express";
  urgencyName: string;
  urgencyPrice: number;
  totalPrice: number;
}

/**
 * Calcul tarifaire pour un document individuel.
 */
export function calculateDocumentItemPrice(item: DocumentItemInput): DocumentItemBreakdown {
  const docTypeStr = item.documentType || "autre";
  const matchedDoc = DOCUMENT_TYPES.find((d) => d.id === docTypeStr);
  const documentName = matchedDoc ? matchedDoc.name : "Document officiel";
  const isFlatRate = Boolean(matchedDoc?.isFlatRate);
  const basePrice = matchedDoc?.flatPrice ?? matchedDoc?.basePrice ?? 30;

  const numPages = Math.max(1, Math.round(Number(item.numberOfPages) || 1));

  let unitPricePerPage = basePrice;
  let translationPrice = basePrice;
  let standardGrossPrice = basePrice * numPages;
  let volumeDiscount = 0;

  if (isFlatRate) {
    unitPricePerPage = basePrice;
    translationPrice = basePrice;
    standardGrossPrice = basePrice;
    volumeDiscount = 0;
  } else {
    if (numPages >= 10) {
      unitPricePerPage = Math.max(15, basePrice - 10);
    } else if (numPages >= 3) {
      unitPricePerPage = Math.max(20, basePrice - 5);
    } else {
      unitPricePerPage = basePrice;
    }
    translationPrice = unitPricePerPage * numPages;
    volumeDiscount = Math.max(0, standardGrossPrice - translationPrice);
  }

  return {
    id: item.id,
    documentType: docTypeStr,
    documentName,
    numberOfPages: isFlatRate ? 1 : numPages,
    isFlatRate,
    unitPricePerPage,
    standardGrossPrice,
    translationPrice,
    volumeDiscount,
  };
}

/**
 * Calcul officiel et centralisé du prix d'une traduction certifiée (mono ou multi-documents).
 * Utilisé à la fois côté client et côté serveur (API calculate-price & Stripe session).
 */
export function calculateOrderPrice(params: CalculationParams): DetailedPriceBreakdown {
  const hasItemsArray = Array.isArray(params.items) && params.items.length > 0;
  const rawItems: DocumentItemInput[] = hasItemsArray
    ? params.items!
    : [{ documentType: params.documentType, numberOfPages: params.numberOfPages ?? 1 }];

  const items = rawItems.map(calculateDocumentItemPrice);

  const translationPrice = items.reduce((sum, it) => sum + it.translationPrice, 0);
  const standardGrossPrice = items.reduce((sum, it) => sum + it.standardGrossPrice, 0);
  const volumeDiscount = items.reduce((sum, it) => sum + it.volumeDiscount, 0);
  const totalPages = items.reduce((sum, it) => sum + it.numberOfPages, 0);
  const numDocs = hasItemsArray
    ? items.length
    : Math.max(1, Math.round(Number(params.numberOfDocuments) || 1));

  const firstItem = items[0];
  const documentSummary = items.map((it) => it.documentName).join(" + ");

  const deliveryMethod = params.deliveryMethod || "email";
  const matchedDelivery = DELIVERY_OPTIONS.find((d) => d.id === deliveryMethod) || DELIVERY_OPTIONS[0];
  const deliveryPrice = matchedDelivery.price;
  const deliveryName = matchedDelivery.name;

  const legalization = params.legalization || "none";
  const matchedLegalization = LEGALIZATION_OPTIONS.find((l) => l.id === legalization) || LEGALIZATION_OPTIONS[0];
  const legalizationUnitPrice = matchedLegalization.price;
  const legalizationPrice = legalizationUnitPrice * numDocs;
  const legalizationName = matchedLegalization.name;

  const urgencyId: "standard" | "express" = params.urgency === "express" ? "express" : "standard";
  const matchedUrgency = URGENCY_OPTIONS.find((u) => u.id === urgencyId) || URGENCY_OPTIONS[0];
  const urgencyPrice = matchedUrgency.price;
  const urgencyName = matchedUrgency.name;

  const totalPrice = translationPrice + deliveryPrice + legalizationPrice + urgencyPrice;

  return {
    items,
    documentSummary,
    totalPages,
    documentType: items.length === 1 ? firstItem.documentType : "multiple",
    documentName: items.length === 1 ? firstItem.documentName : documentSummary,
    numberOfPages: totalPages,
    numberOfDocuments: numDocs,
    isFlatRate: items.length === 1 && firstItem.isFlatRate,
    unitPricePerPage: firstItem.unitPricePerPage,
    standardGrossPrice,
    translationPrice,
    volumeDiscount,
    deliveryMethod,
    deliveryName,
    deliveryPrice,
    legalization,
    legalizationName,
    legalizationUnitPrice,
    legalizationPrice,
    urgency: urgencyId,
    urgencyName,
    urgencyPrice,
    totalPrice,
  };
}

/** Formate un montant en euros propre (ex: 25,00 € ou 30 €) */
export function formatEuros(amount: number, forceDecimals = true): string {
  if (forceDecimals || amount % 1 !== 0) {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 2 }).format(amount);
  }
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 0 }).format(amount);
}
