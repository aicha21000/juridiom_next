"use client";
import React, { useEffect, useState, useRef, Suspense } from "react";
import Cookies from "js-cookie";
import DOMPurify from "dompurify";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { useTheme } from "../context/ThemeContext";
import useScrollToTop from "../hooks/useScrollToTop";
import { ensureEssentialConsent, setCookieWithConsent } from "../utils/cookieUtils";
import {
  DOCUMENT_TYPES,
  DELIVERY_OPTIONS,
  LEGALIZATION_OPTIONS,
  URGENCY_OPTIONS,
  calculateOrderPrice,
  calculateDocumentItemPrice,
  formatEuros,
  DetailedPriceBreakdown,
  DocumentTypeId,
} from "../utils/pricing";
import {
  FaCheck,
  FaArrowRight,
  FaArrowLeft,
  FaCloudUploadAlt,
  FaTrash,
  FaFileAlt,
  FaInfoCircle,
  FaLock,
  FaShieldAlt,
  FaGavel,
  FaLightbulb,
  FaPlus,
  FaTimes,
} from "react-icons/fa";

interface UploadedFile {
  name: string;
  url: string;
  path: string;
}

interface OrderDocumentEntry {
  id: string;
  documentType: DocumentTypeId;
  numberOfPages: number;
  files: UploadedFile[];
}

interface ServiceOrder {
  items: OrderDocumentEntry[];
  mailClient: string;
  numberOfPages: number;
  numberOfDocuments: number;
  deliveryMethod: string;
  legalization: string;
  totalPrice: number;
  comment?: string;
  files?: UploadedFile[];
  documentType: string;
  urgency: "standard" | "express";
  sessionId?: string;
}

const createEntryId = () =>
  `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

const Tooltip = ({ text }: { text: string }) => {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative inline-block ml-1 align-middle">
      <button
        type="button"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        className="text-gray-400 hover:text-[#ba1728] transition-colors focus:outline-none"
        aria-label="En savoir plus"
      >
        <FaInfoCircle className="text-xs" />
      </button>
      {visible && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 text-xs text-white bg-[#1d1d1b] rounded-xl shadow-xl leading-relaxed pointer-events-none">
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#1d1d1b]" />
        </span>
      )}
    </span>
  );
};

function ServicesContent() {
  useScrollToTop();
  const { isDarkMode } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Étapes du parcours : 1 à 4
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // État de la commande multi-documents
  const [documents, setDocuments] = useState<OrderDocumentEntry[]>([]);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [draggingDocId, setDraggingDocId] = useState<string | null>(null);
  const [showAddDocSelector, setShowAddDocSelector] = useState<boolean>(false);

  const [mailClient, setMailClient] = useState<string>("");
  const [comment, setComment] = useState<string>("");
  const [selectedDelivery, setSelectedDelivery] = useState<string>("email");
  const [selectedLegalization, setSelectedLegalization] = useState<string>("none");
  const [urgency, setUrgency] = useState<"standard" | "express">("standard");

  const [errorMessage, setErrorMessage] = useState<string>("");
  const sessionIdRef = useRef<string>(Math.random().toString(36).substring(7));
  const initialLoadRef = useRef<boolean>(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Chargement initial : paramètre URL ?doc= ou panier existant
  useEffect(() => {
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;
    ensureEssentialConsent();

    const docParam = searchParams.get("doc");
    const matchedParamDoc = docParam
      ? DOCUMENT_TYPES.find((d) => d.id === docParam)
      : undefined;

    let loadedFromCart = false;
    const rawLocal = typeof window !== "undefined" ? localStorage.getItem("cart") : null;
    const rawCookie = Cookies.get("cart");
    const rawCart = rawLocal || rawCookie;

    if (rawCart && !matchedParamDoc) {
      try {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const item = parsed[0];
          if (Array.isArray(item.items) && item.items.length > 0) {
            const restored: OrderDocumentEntry[] = item.items
              .filter((it: any) =>
                DOCUMENT_TYPES.some((d) => d.id === it.documentType)
              )
              .map((it: any) => ({
                id: it.id || createEntryId(),
                documentType: it.documentType as DocumentTypeId,
                numberOfPages: Math.max(1, Number(it.numberOfPages) || 1),
                files: Array.isArray(it.files) ? it.files : [],
              }));
            if (restored.length > 0) {
              setDocuments(restored);
              loadedFromCart = true;
            }
          } else if (
            item.documentType &&
            DOCUMENT_TYPES.some((d) => d.id === item.documentType)
          ) {
            setDocuments([
              {
                id: createEntryId(),
                documentType: item.documentType as DocumentTypeId,
                numberOfPages: Math.max(1, Number(item.numberOfPages) || 1),
                files: Array.isArray(item.files) ? item.files : [],
              },
            ]);
            loadedFromCart = true;
          }
          if (item.deliveryMethod) setSelectedDelivery(item.deliveryMethod);
          if (item.legalization) setSelectedLegalization(item.legalization);
          if (item.urgency === "express" || item.urgency === "standard") {
            setUrgency(item.urgency);
          }
          if (item.mailClient) setMailClient(item.mailClient);
          if (item.comment) setComment(item.comment);
          if (item.sessionId) sessionIdRef.current = item.sessionId;
        }
      } catch (e) {
        console.error("Erreur lecture panier existant", e);
      }
    }

    if (!loadedFromCart && matchedParamDoc) {
      setDocuments([
        {
          id: createEntryId(),
          documentType: matchedParamDoc.id,
          numberOfPages: 1,
          files: [],
        },
      ]);
    }

    const storedMail =
      (typeof window !== "undefined" ? localStorage.getItem("mailClient") : null) ||
      Cookies.get("mailClient");
    if (storedMail && storedMail !== "undefined") {
      setMailClient((prev) => prev || storedMail);
    }
  }, [searchParams]);

  // Liste consolidée de tous les fichiers téléversés sur l'ensemble des documents
  const allUploadedFiles: UploadedFile[] = documents.flatMap((d) => d.files);

  // Suivi de session Firebase pour ne pas perdre les fichiers en cas de redirection Stripe
  useEffect(() => {
    let isMounted = true;
    const updateActivity = async () => {
      if (!isMounted || allUploadedFiles.length === 0) return;
      try {
        await fetch(`/api/services/update-session-activity`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            files: allUploadedFiles,
          }),
          credentials: "include",
        });
      } catch (err) {
        console.error("Erreur mise à jour activité:", err);
      }
    };

    const interval = setInterval(updateActivity, 5 * 60 * 1000);
    updateActivity();

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [allUploadedFiles.length]);

  // Calcul transparent certifié (mono ou multi-documents)
  const breakdown: DetailedPriceBreakdown | null =
    documents.length > 0
      ? calculateOrderPrice({
          items: documents.map((d) => ({
            id: d.id,
            documentType: d.documentType,
            numberOfPages: d.numberOfPages,
          })),
          deliveryMethod: selectedDelivery,
          legalization: selectedLegalization,
          urgency,
        })
      : null;

  // Sélection / désélection à l'étape 1
  const toggleDocumentSelection = (docId: DocumentTypeId) => {
    setErrorMessage("");
    setDocuments((prev) => {
      const exists = prev.some((d) => d.documentType === docId);
      if (exists) {
        return prev.filter((d) => d.documentType !== docId);
      }
      return [
        ...prev,
        {
          id: createEntryId(),
          documentType: docId,
          numberOfPages: 1,
          files: [],
        },
      ];
    });
  };

  // Ajout explicite d'un document supplémentaire (même si un type identique existe déjà)
  const addDocumentEntry = (docId: DocumentTypeId) => {
    setErrorMessage("");
    setDocuments((prev) => [
      ...prev,
      {
        id: createEntryId(),
        documentType: docId,
        numberOfPages: 1,
        files: [],
      },
    ]);
    setShowAddDocSelector(false);
  };

  const removeDocumentEntry = (entryId: string) => {
    setErrorMessage("");
    setDocuments((prev) => prev.filter((d) => d.id !== entryId));
  };

  const updateDocumentPages = (entryId: string, nextPages: number) => {
    const safePages = Math.max(1, isNaN(nextPages) ? 1 : nextPages);
    setDocuments((prev) =>
      prev.map((d) => (d.id === entryId ? { ...d, numberOfPages: safePages } : d))
    );
  };

  // Téléversement multi-fichiers rattaché à un document précis
  const uploadFilesForDoc = async (entryId: string, fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setErrorMessage("");
    setUploadingDocId(entryId);

    const formData = new FormData();
    for (const file of files) {
      const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];
      if (!allowedTypes.includes(file.type)) {
        setErrorMessage("Formats acceptés : PDF, PNG, JPG, JPEG uniquement.");
        setUploadingDocId(null);
        return;
      }
      formData.append("files", file);
    }

    try {
      const response = await fetch(`/api/services/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) throw new Error("Erreur de téléversement");

      const result = await response.json();
      const newFiles: UploadedFile[] = (result.fileUrls || []).map((f: any) => ({
        name: f.name,
        url: f.url,
        path: f.path,
      }));

      setDocuments((prev) =>
        prev.map((d) =>
          d.id === entryId ? { ...d, files: [...d.files, ...newFiles] } : d
        )
      );
    } catch (error) {
      console.error("Erreur téléversement:", error);
      setErrorMessage("Le téléversement a échoué. Veuillez réessayer ou contacter le cabinet.");
    } finally {
      setUploadingDocId(null);
      const inputEl = fileInputRefs.current[entryId];
      if (inputEl) inputEl.value = "";
    }
  };

  const handleDeleteFile = async (entryId: string, filePath: string) => {
    try {
      const fileName = filePath.split("/").pop();
      await fetch(`/api/services/delete/${fileName}`, {
        method: "DELETE",
        credentials: "include",
      });
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === entryId
            ? { ...d, files: d.files.filter((f) => f.path !== filePath) }
            : d
        )
      );
    } catch (err) {
      console.error("Erreur suppression:", err);
    }
  };

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  // Validation d'étape
  const validateStep = (step: number): boolean => {
    setErrorMessage("");
    if (step === 1) {
      if (documents.length === 0) {
        setErrorMessage("Veuillez sélectionner au moins un document à faire traduire.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (documents.length === 0) {
        setErrorMessage("Veuillez sélectionner au moins un document à faire traduire.");
        return false;
      }
      for (const doc of documents) {
        const cfg = DOCUMENT_TYPES.find((d) => d.id === doc.documentType);
        if (!cfg?.isFlatRate && (doc.numberOfPages < 1 || isNaN(doc.numberOfPages))) {
          setErrorMessage(`Veuillez indiquer un nombre de pages valide pour : ${cfg?.name || "votre document"}.`);
          return false;
        }
      }
      if (!mailClient.trim()) {
        setErrorMessage("Veuillez renseigner votre adresse email pour recevoir la traduction.");
        return false;
      }
      if (!isValidEmail(mailClient)) {
        setErrorMessage("Veuillez saisir une adresse email valide.");
        return false;
      }
      return true;
    }
    return true;
  };

  const goToNextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3 | 4);
        window.scrollTo({ top: 100, behavior: "smooth" });
      }
    }
  };

  const goToPreviousStep = () => {
    setErrorMessage("");
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
      window.scrollTo({ top: 100, behavior: "smooth" });
    }
  };

  // Finalisation et enregistrement dans le panier
  const handleFinalizeOrder = async () => {
    if (!validateStep(2) || !breakdown) {
      setCurrentStep(2);
      return;
    }

    ensureEssentialConsent();

    const sanitizedComment = DOMPurify.sanitize(comment);
    const trimmedEmail = mailClient.trim();

    // Sauvegarde explicite des fichiers dans temp_sessions avant redirection vers /panier
    if (allUploadedFiles.length > 0) {
      try {
        await fetch(`/api/services/update-session-activity`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: sessionIdRef.current,
            files: allUploadedFiles,
          }),
          credentials: "include",
        });
      } catch (err) {
        console.error("Erreur sauvegarde session fichiers:", err);
      }
    }

    const normalizedItems: OrderDocumentEntry[] = documents.map((d) => {
      const cfg = DOCUMENT_TYPES.find((t) => t.id === d.documentType);
      return {
        ...d,
        numberOfPages: cfg?.isFlatRate ? 1 : d.numberOfPages,
      };
    });

    const fullOrderItem: ServiceOrder = {
      items: normalizedItems,
      documentType: breakdown.documentType,
      numberOfPages: breakdown.numberOfPages,
      numberOfDocuments: breakdown.numberOfDocuments,
      deliveryMethod: selectedDelivery,
      legalization: selectedLegalization,
      urgency,
      totalPrice: breakdown.totalPrice,
      mailClient: trimmedEmail,
      comment: sanitizedComment,
      files: allUploadedFiles,
      sessionId: sessionIdRef.current,
    };

    // Version allégée pour le cookie (limite 4 Ko navigateur)
    const compactFiles = (files: UploadedFile[]) =>
      files.map((f) => ({ name: f.name, path: f.path, url: "" }));

    const cookieOrderItem: ServiceOrder = {
      ...fullOrderItem,
      items: normalizedItems.map((it) => ({
        ...it,
        files: compactFiles(it.files),
      })),
      files: compactFiles(allUploadedFiles),
    };

    localStorage.setItem("cart", JSON.stringify([fullOrderItem]));
    setCookieWithConsent("cart", JSON.stringify([cookieOrderItem]), { expires: 7, path: "/" });
    setCookieWithConsent("mailClient", trimmedEmail, { expires: 7 });
    localStorage.setItem("mailClient", trimmedEmail);

    router.push("/panier");
  };

  const steps = [
    { number: 1, title: "Nature des documents" },
    { number: 2, title: "Fichiers & Coordonnées" },
    { number: 3, title: "Options de délivrance" },
    { number: 4, title: "Récapitulatif" },
  ];

  // Calcul du nombre d'occurrences de chaque type pour l'affichage numéroté (ex: Acte de naissance #1 / #2)
  const typeCounts = documents.reduce<Record<string, number>>((acc, d) => {
    acc[d.documentType] = (acc[d.documentType] || 0) + 1;
    return acc;
  }, {});
  const typeRunningIndex: Record<string, number> = {};

  return (
    <div className={`min-h-screen py-12 transition-colors duration-300 ${isDarkMode ? "bg-gray-950 text-gray-100" : "bg-white text-gray-900"}`}>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* En-tête sobre et digne */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-[#ba1728] bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 mb-3">
            <span>Experte Judiciaire • Cour d&apos;Appel de Dijon</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
            Demande de Traduction Certifiée Conforme
          </h1>
          <p className="text-xs sm:text-sm opacity-70 max-w-xl mx-auto leading-relaxed">
            Configurez votre dossier en 4 étapes simples. Chaque traduction officielle est délivrée sous la responsabilité personnelle d&apos;Aicha Salhi.
          </p>
        </div>

        {/* Indicateur de progression (Stepper sobre et fin) */}
        <nav aria-label="Progression de la commande" className="mb-10">
          <div className="flex items-center justify-between max-w-2xl mx-auto relative">
            <div className="absolute top-4 left-6 right-6 h-0.5 bg-gray-200 dark:bg-gray-800 -z-0" />
            <div
              className="absolute top-4 left-6 h-0.5 bg-[#ba1728] transition-all duration-300 -z-0"
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 92}%` }}
            />

            {steps.map((s) => {
              const isPassed = currentStep > s.number;
              const isCurrent = currentStep === s.number;
              return (
                <div key={s.number} className="relative z-10 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (s.number < currentStep || validateStep(currentStep)) {
                        setCurrentStep(s.number as 1 | 2 | 3 | 4);
                      }
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      isPassed
                        ? "bg-[#ba1728] text-white"
                        : isCurrent
                          ? "bg-[#ba1728] text-white ring-4 ring-red-50 dark:ring-red-950/50"
                          : isDarkMode
                            ? "bg-gray-900 text-gray-500 border border-gray-800"
                            : "bg-white text-gray-400 border border-gray-200"
                    }`}
                  >
                    {isPassed ? <FaCheck className="text-[10px]" /> : s.number}
                  </button>
                  <span
                    className={`mt-1.5 text-[11px] font-medium text-center hidden sm:block ${
                      isCurrent
                        ? "text-[#ba1728] font-bold"
                        : isPassed
                          ? isDarkMode
                            ? "text-gray-300"
                            : "text-gray-700"
                          : "text-gray-400"
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
              );
            })}
          </div>
        </nav>

        {/* Message d'erreur éventuel */}
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2.5">
            <FaInfoCircle className="flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Colonne Principale (8/12) */}
          <div className="lg:col-span-8">

            {/* ============================================================ */}
            {/* ÉTAPE 1 : NATURE DES DOCUMENTS (MULTI-SÉLECTION)             */}
            {/* ============================================================ */}
            {currentStep === 1 && (
              <section className={`p-6 sm:p-7 rounded-2xl border ${isDarkMode ? "bg-gray-900/60 border-gray-800" : "bg-white border-gray-200"} shadow-xs`}>
                <div className="mb-6">
                  <h2 className="text-lg font-bold mb-1">
                    1. Sélectionnez votre ou vos documents
                  </h2>
                  <p className="text-xs opacity-70">
                    Vous pouvez sélectionner plusieurs documents différents dans la même commande (par exemple un acte de mariage et un casier judiciaire).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {DOCUMENT_TYPES.map((doc) => {
                    const countForType = documents.filter((d) => d.documentType === doc.id).length;
                    const isSelected = countForType > 0;
                    return (
                      <div
                        key={doc.id}
                        role="checkbox"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onClick={() => toggleDocumentSelection(doc.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleDocumentSelection(doc.id);
                          }
                        }}
                        className={`cursor-pointer p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between relative select-none ${
                          isSelected
                            ? "border-[#ba1728] bg-red-50/20 dark:bg-red-950/20 shadow-xs"
                            : isDarkMode
                              ? "border-gray-800 bg-gray-900/40 hover:border-gray-700"
                              : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-lg">{doc.icon}</span>
                              <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                                {doc.name}
                              </h3>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-xs font-bold text-[#ba1728] whitespace-nowrap">
                                {formatEuros(doc.flatPrice ?? doc.basePrice, false)}
                              </span>
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] border transition-colors ${
                                  isSelected
                                    ? "bg-[#ba1728] border-[#ba1728] text-white"
                                    : isDarkMode
                                      ? "border-gray-700 bg-gray-800/40"
                                      : "border-gray-300 bg-white"
                                }`}
                              >
                                {isSelected && <FaCheck />}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs opacity-70 leading-relaxed">
                            {doc.description}
                          </p>
                          {doc.id === "permis" && isSelected && (
                            <label
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                              className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 cursor-pointer text-xs ${
                                isDarkMode ? "border-gray-800 text-gray-200" : "border-red-100 text-gray-800"
                              }`}
                            >
                              <span className="flex items-center gap-2 font-medium">
                                <input
                                  type="checkbox"
                                  checked={documents.some((d) => d.documentType === "capacite_permis")}
                                  onChange={() => toggleDocumentSelection("capacite_permis")}
                                  className="w-4 h-4 accent-[#ba1728] rounded cursor-pointer"
                                />
                                <span>Inclure la capacité de permis de conduire</span>
                              </span>
                              <span className="font-bold text-[#ba1728] whitespace-nowrap">+30 €</span>
                            </label>
                          )}
                          {countForType > 1 && (
                            <span className="inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-[#ba1728]">
                              {countForType} exemplaires sélectionnés
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Résumé de la sélection courante */}
                <div className={`mt-6 p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDarkMode ? "bg-gray-800/30 border-gray-800" : "bg-gray-50 border-gray-200"}`}>
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-200 block">
                      {documents.length === 0
                        ? "Aucun document sélectionné pour le moment"
                        : `${documents.length} document${documents.length > 1 ? "s" : ""} sélectionné${documents.length > 1 ? "s" : ""} :`}
                    </span>
                    {documents.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {documents.map((entry) => {
                          const cfg = DOCUMENT_TYPES.find((t) => t.id === entry.documentType);
                          return (
                            <span
                              key={entry.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${isDarkMode ? "bg-gray-900 border-gray-700 text-gray-200" : "bg-white border-gray-200 text-gray-800"}`}
                            >
                              <span>{cfg?.icon}</span>
                              <span>{cfg?.name}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeDocumentEntry(entry.id);
                                }}
                                className="text-gray-400 hover:text-[#ba1728] ml-0.5"
                                title="Retirer ce document"
                              >
                                <FaTimes className="text-[10px]" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={goToNextStep}
                    className="px-6 py-2.5 rounded-xl bg-[#ba1728] hover:bg-[#a01322] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors flex-shrink-0"
                  >
                    <span>Continuer vers les fichiers</span>
                    <FaArrowRight className="text-[10px]" />
                  </button>
                </div>
              </section>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 2 : FICHIERS, PAGES PAR DOCUMENT & COORDONNÉES         */}
            {/* ============================================================ */}
            {currentStep === 2 && (
              <section className={`p-6 sm:p-7 rounded-2xl border ${isDarkMode ? "bg-gray-900/60 border-gray-800" : "bg-white border-gray-200"} shadow-xs space-y-6`}>
                <div>
                  <h2 className="text-lg font-bold mb-1">
                    2. Déposez vos documents &amp; vos coordonnées
                  </h2>
                  <p className="text-xs opacity-70">
                    Déposez les fichiers correspondant à chacun des {documents.length} document{documents.length > 1 ? "s" : ""} de votre commande. Une photographie nette prise avec votre smartphone convient.
                  </p>
                </div>

                {/* Consignes de numérisation discrètes */}
                <div className={`p-4 rounded-xl border text-xs leading-relaxed ${isDarkMode ? "bg-gray-800/40 border-gray-700 text-gray-300" : "bg-gray-50 border-gray-200 text-gray-700"}`}>
                  <div className="font-semibold flex items-center gap-1.5 mb-1.5 text-gray-900 dark:text-white">
                    <FaLightbulb className="text-amber-500" />
                    <span>Recommandations de prise de vue :</span>
                  </div>
                  <p className="opacity-80">
                    Posez chaque document bien à plat, veillez à ce que les 4 coins, le texte et les tampons d&apos;origine soient parfaitement lisibles et sans reflets.
                  </p>
                </div>

                {/* Un bloc par document */}
                <div className="space-y-5">
                  {documents.map((docEntry, idx) => {
                    const docConfig =
                      DOCUMENT_TYPES.find((d) => d.id === docEntry.documentType) ||
                      DOCUMENT_TYPES[0];
                    const itemPrice = calculateDocumentItemPrice({
                      documentType: docEntry.documentType,
                      numberOfPages: docEntry.numberOfPages,
                    });
                    const isUploadingThis = uploadingDocId === docEntry.id;
                    const isDraggingThis = draggingDocId === docEntry.id;

                    typeRunningIndex[docEntry.documentType] =
                      (typeRunningIndex[docEntry.documentType] || 0) + 1;
                    const suffix =
                      typeCounts[docEntry.documentType] > 1
                        ? ` (#${typeRunningIndex[docEntry.documentType]})`
                        : "";

                    return (
                      <div
                        key={docEntry.id}
                        className={`p-4 sm:p-5 rounded-xl border space-y-4 ${
                          isDarkMode
                            ? "bg-gray-900/50 border-gray-800"
                            : "bg-gray-50/40 border-gray-200"
                        }`}
                      >
                        {/* En-tête du document */}
                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-200/70 dark:border-gray-800">
                          <div className="flex items-center gap-2.5">
                            <span className="text-lg">{docConfig.icon}</span>
                            <div>
                              <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                                {documents.length > 1 ? `Document ${idx + 1} : ` : ""}
                                {docConfig.name}
                                {suffix}
                              </h3>
                              <p className="text-[11px] opacity-60">
                                {itemPrice.isFlatRate
                                  ? "Tarif forfaitaire officiel"
                                  : `${itemPrice.numberOfPages} page(s) • ${formatEuros(itemPrice.unitPricePerPage)} / page`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-[#ba1728]">
                              {formatEuros(itemPrice.translationPrice)}
                            </span>
                            {documents.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeDocumentEntry(docEntry.id)}
                                className="text-xs text-gray-400 hover:text-red-500 p-1.5 rounded-lg transition-colors"
                                title="Retirer ce document"
                              >
                                <FaTrash />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Zone de téléversement pour ce document */}
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDraggingDocId(docEntry.id);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setDraggingDocId(null);
                          }}
                          onDrop={async (e) => {
                            e.preventDefault();
                            setDraggingDocId(null);
                            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                              await uploadFilesForDoc(docEntry.id, e.dataTransfer.files);
                            }
                          }}
                          className={`border border-dashed rounded-xl p-5 text-center transition-colors ${
                            isDraggingThis
                              ? "border-[#ba1728] bg-red-50/30 dark:bg-red-950/20"
                              : "border-gray-300 dark:border-gray-700 hover:border-gray-400 bg-white/60 dark:bg-gray-900/30"
                          }`}
                        >
                          <FaCloudUploadAlt
                            className={`mx-auto text-2xl mb-1.5 ${
                              isDraggingThis ? "text-[#ba1728]" : "text-gray-400"
                            }`}
                          />
                          <p className="text-xs font-semibold mb-1">
                            {isDraggingThis
                              ? "Relâchez pour déposer vos fichiers"
                              : `Déposez votre ${docConfig.name.toLowerCase()} ici`}
                          </p>
                          <p className="text-[11px] opacity-60 mb-3">
                            PDF, JPG, JPEG, PNG · Plusieurs fichiers acceptés (recto/verso, pages multiples)
                          </p>
                          <label className="inline-block px-4 py-2 rounded-lg bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity">
                            {isUploadingThis
                              ? "Téléversement en cours…"
                              : docEntry.files.length === 0
                                ? "Sélectionner un ou plusieurs fichiers"
                                : "Ajouter d'autres fichiers"}
                            <input
                              ref={(el) => {
                                fileInputRefs.current[docEntry.id] = el;
                              }}
                              type="file"
                              multiple
                              accept=".pdf,.png,.jpg,.jpeg"
                              onChange={(e) =>
                                e.target.files && uploadFilesForDoc(docEntry.id, e.target.files)
                              }
                              disabled={isUploadingThis}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {/* Liste des fichiers pour ce document */}
                        {docEntry.files.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-semibold text-gray-500 block">
                              Fichiers joints ({docEntry.files.length}) :
                            </span>
                            {docEntry.files.map((file, fileIdx) => (
                              <div
                                key={`${file.path}_${fileIdx}`}
                                className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                                  isDarkMode
                                    ? "bg-gray-800/40 border-gray-800"
                                    : "bg-white border-gray-200"
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate pr-2">
                                  <FaFileAlt className="text-[#ba1728] flex-shrink-0" />
                                  <span className="font-medium truncate">{file.name}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFile(docEntry.id, file.path)}
                                  className="text-gray-400 hover:text-red-500 p-1 flex-shrink-0 transition-colors"
                                  title="Supprimer ce fichier"
                                >
                                  <FaTrash className="text-xs" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Nombre de pages de ce document */}
                        <div className="pt-3 border-t border-gray-200/70 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <label
                              htmlFor={`pages-${docEntry.id}`}
                              className="font-semibold text-xs block"
                            >
                              Nombre de pages ({docConfig.name})
                            </label>
                            <p className="text-[11px] opacity-60">
                              {docConfig.isFlatRate
                                ? `Forfait officiel de ${formatEuros(docConfig.flatPrice ?? itemPrice.translationPrice, false)} applicable pour ce type de document.`
                                : "Tarif dégressif calculé automatiquement dès 3 pages."}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!!docConfig.isFlatRate || docEntry.numberOfPages <= 1}
                              onClick={() =>
                                updateDocumentPages(docEntry.id, docEntry.numberOfPages - 1)
                              }
                              className="w-8 h-8 rounded-lg border text-xs font-bold flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                              -
                            </button>
                            <input
                              id={`pages-${docEntry.id}`}
                              type="number"
                              min="1"
                              disabled={!!docConfig.isFlatRate}
                              value={docConfig.isFlatRate ? 1 : docEntry.numberOfPages}
                              onChange={(e) =>
                                updateDocumentPages(
                                  docEntry.id,
                                  parseInt(e.target.value, 10) || 1
                                )
                              }
                              className="w-14 h-8 text-center font-semibold text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent"
                            />
                            <button
                              type="button"
                              disabled={!!docConfig.isFlatRate}
                              onClick={() =>
                                updateDocumentPages(docEntry.id, docEntry.numberOfPages + 1)
                              }
                              className="w-8 h-8 rounded-lg border text-xs font-bold flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {docEntry.documentType === "permis" && (
                          <label
                            className={`pt-3 border-t flex items-center justify-between gap-2 cursor-pointer text-xs ${
                              isDarkMode ? "border-gray-800 text-gray-200" : "border-gray-200/70 text-gray-800"
                            }`}
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <input
                                type="checkbox"
                                checked={documents.some((d) => d.documentType === "capacite_permis")}
                                onChange={() => toggleDocumentSelection("capacite_permis")}
                                className="w-4 h-4 accent-[#ba1728] rounded cursor-pointer"
                              />
                              <span>Inclure également la capacité de permis de conduire</span>
                            </span>
                            <span className="font-bold text-[#ba1728] whitespace-nowrap">+30 €</span>
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Ajouter un autre document directement depuis l'étape 2 */}
                <div>
                  {!showAddDocSelector ? (
                    <button
                      type="button"
                      onClick={() => setShowAddDocSelector(true)}
                      className={`w-full py-3 px-4 rounded-xl border border-dashed text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                        isDarkMode
                          ? "border-gray-700 text-gray-300 hover:border-[#ba1728] hover:text-white"
                          : "border-gray-300 text-gray-700 hover:border-[#ba1728] hover:text-[#ba1728]"
                      }`}
                    >
                      <FaPlus className="text-[10px]" />
                      <span>Ajouter un autre document à cette commande (ex : casier, acte, diplôme…)</span>
                    </button>
                  ) : (
                    <div className={`p-4 rounded-xl border space-y-3 ${isDarkMode ? "bg-gray-800/30 border-gray-700" : "bg-gray-50 border-gray-200"}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">Choisissez le document à ajouter :</span>
                        <button
                          type="button"
                          onClick={() => setShowAddDocSelector(false)}
                          className="text-xs text-gray-400 hover:text-gray-600"
                        >
                          <FaTimes />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {DOCUMENT_TYPES.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => addDocumentEntry(d.id)}
                            className={`p-2 rounded-lg border text-left text-[11px] font-medium flex items-center gap-1.5 transition-colors hover:border-[#ba1728] ${
                              isDarkMode
                                ? "bg-gray-900 border-gray-800 text-gray-200"
                                : "bg-white border-gray-200 text-gray-800"
                            }`}
                          >
                            <span>{d.icon}</span>
                            <span className="truncate">{d.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Email de réception */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <label htmlFor="emailInput" className="font-semibold text-xs block mb-1">
                    Adresse email de réception <span className="text-[#ba1728]">*</span>
                  </label>
                  <p className="text-[11px] opacity-60 mb-2">
                    Votre exemplaire numérique certifié et votre reçu d&apos;honoraires vous seront adressés à cette adresse.
                  </p>
                  <input
                    id="emailInput"
                    type="email"
                    value={mailClient}
                    onChange={(e) => setMailClient(e.target.value)}
                    placeholder="adresse.email@exemple.com"
                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-xs focus:ring-1 focus:ring-gray-400 focus:outline-none"
                    required
                  />
                </div>

                {/* Instructions particulières */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <label htmlFor="commentsInput" className="font-semibold text-xs block mb-1">
                    Observations ou transcription particulière (facultatif)
                  </label>
                  <textarea
                    id="commentsInput"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={2}
                    placeholder="Orthographe exacte des noms d'après le passeport, remarques..."
                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-xs focus:ring-1 focus:ring-gray-400 focus:outline-none"
                  />
                </div>

                {/* Boutons d'étape */}
                <div className="mt-8 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={goToPreviousStep}
                    className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-medium flex items-center gap-1.5"
                  >
                    <FaArrowLeft className="text-[10px]" />
                    <span>Retour</span>
                  </button>
                  <button
                    type="button"
                    onClick={goToNextStep}
                    className="px-6 py-2.5 rounded-xl bg-[#ba1728] hover:bg-[#a01322] text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <span>Continuer vers les options</span>
                    <FaArrowRight className="text-[10px]" />
                  </button>
                </div>
              </section>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 3 : OPTIONS & MODES DE DÉLIVRANCE                      */}
            {/* ============================================================ */}
            {currentStep === 3 && (
              <section className={`p-6 sm:p-7 rounded-2xl border ${isDarkMode ? "bg-gray-900/60 border-gray-800" : "bg-white border-gray-200"} shadow-xs space-y-6`}>
                <div>
                  <h2 className="text-lg font-bold mb-1">
                    3. Modes de délivrance et formalités
                  </h2>
                  <p className="text-xs opacity-70">
                    Sélectionnez le mode de remise de vos traductions ainsi que les éventuelles formalités requises pour le dossier.
                  </p>
                </div>

                {/* Mode de délivrance */}
                <div>
                  <label className="font-semibold text-xs block mb-2.5 text-gray-700 dark:text-gray-300">
                    Mode d&apos;expédition / Remise des documents
                  </label>
                  <div className="space-y-2">
                    {DELIVERY_OPTIONS.map((opt) => {
                      const isSelected = selectedDelivery === opt.id;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setSelectedDelivery(opt.id)}
                          className={`cursor-pointer p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                            isSelected
                              ? "border-[#ba1728] bg-red-50/20 dark:bg-red-950/20 shadow-xs"
                              : isDarkMode
                                ? "border-gray-800 bg-gray-900/40 hover:border-gray-700"
                                : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-xs text-gray-900 dark:text-gray-100 flex items-center gap-2">
                              <span>{opt.name}</span>
                              {opt.price === 0 && (
                                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
                                  (Format standard inclus)
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] opacity-60 mt-0.5">{opt.description}</p>
                          </div>
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400 ml-4 whitespace-nowrap">
                            {opt.price === 0 ? "Inclus" : `+ ${formatEuros(opt.price)}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Délai de traitement */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <label className="font-semibold text-xs block mb-2.5 text-gray-700 dark:text-gray-300">
                    Délai de réalisation
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {URGENCY_OPTIONS.map((opt) => {
                      const isSelected = urgency === opt.id;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setUrgency(opt.id)}
                          className={`cursor-pointer p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                            isSelected
                              ? "border-[#ba1728] bg-red-50/20 dark:bg-red-950/20 shadow-xs"
                              : isDarkMode
                                ? "border-gray-800 bg-gray-900/40 hover:border-gray-700"
                                : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-xs">{opt.name}</span>
                              <span className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                                {opt.price === 0 ? "Inclus" : `+ ${formatEuros(opt.price)}`}
                              </span>
                            </div>
                            <span className="inline-block text-[11px] font-medium text-gray-500 mb-1">
                              {opt.delayText}
                            </span>
                            <p className="text-[11px] opacity-60">{opt.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Légalisation */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <label htmlFor="legalSelect" className="font-semibold text-xs text-gray-700 dark:text-gray-300">
                      Formalités de légalisation supplémentaires
                    </label>
                    <Tooltip text="Exigée uniquement par certaines autorités consulaires étrangères pour des pays hors convention. Inutile pour les démarches en France métropolitaine." />
                  </div>
                  <select
                    id="legalSelect"
                    value={selectedLegalization}
                    onChange={(e) => setSelectedLegalization(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent text-xs focus:ring-1 focus:ring-gray-400 focus:outline-none"
                  >
                    {LEGALIZATION_OPTIONS.map((leg) => (
                      <option key={leg.id} value={leg.id} className={isDarkMode ? "bg-gray-900 text-white" : "bg-white text-gray-900"}>
                        {leg.name}{" "}
                        {leg.price > 0
                          ? documents.length > 1
                            ? `(+ ${formatEuros(leg.price)} / doc · soit ${formatEuros(leg.price * documents.length)})`
                            : `(+ ${formatEuros(leg.price)})`
                          : "(Aucune démarche requise)"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Boutons d'étape */}
                <div className="mt-8 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={goToPreviousStep}
                    className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-medium flex items-center gap-1.5"
                  >
                    <FaArrowLeft className="text-[10px]" />
                    <span>Retour</span>
                  </button>
                  <button
                    type="button"
                    onClick={goToNextStep}
                    className="px-6 py-2.5 rounded-xl bg-[#ba1728] hover:bg-[#a01322] text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <span>Vérifier le récapitulatif</span>
                    <FaArrowRight className="text-[10px]" />
                  </button>
                </div>
              </section>
            )}

            {/* ============================================================ */}
            {/* ÉTAPE 4 : RÉCAPITULATIF                                     */}
            {/* ============================================================ */}
            {currentStep === 4 && breakdown && (
              <section className={`p-6 sm:p-7 rounded-2xl border ${isDarkMode ? "bg-gray-900/60 border-gray-800" : "bg-white border-gray-200"} shadow-xs space-y-5`}>
                <div>
                  <h2 className="text-lg font-bold mb-1">
                    4. Synthèse de votre demande
                  </h2>
                  <p className="text-xs opacity-70">
                    Vérifiez les documents et options saisis avant de valider votre commande.
                  </p>
                </div>

                <div className={`p-4 rounded-xl border text-xs space-y-3 ${isDarkMode ? "bg-gray-800/20 border-gray-800" : "bg-gray-50/70 border-gray-200"}`}>
                  <div className="pb-2 border-b border-gray-200 dark:border-gray-800 space-y-2">
                    <span className="font-semibold text-gray-500 block">
                      Documents ({breakdown.items.length}) :
                    </span>
                    {breakdown.items.map((docItem, idx) => {
                      const entry = documents[idx];
                      return (
                        <div
                          key={entry?.id || idx}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pl-2 border-l-2 border-[#ba1728]"
                        >
                          <div>
                            <span className="font-bold">{docItem.documentName}</span>
                            <span className="text-gray-500 ml-1.5">
                              ({docItem.isFlatRate ? "Forfait" : `${docItem.numberOfPages} page(s)`})
                            </span>
                            {entry?.files && entry.files.length > 0 && (
                              <div className="text-[11px] opacity-70 mt-0.5">
                                {entry.files.map((f) => f.name).join(", ")}
                              </div>
                            )}
                          </div>
                          <span className="font-bold whitespace-nowrap">
                            {formatEuros(docItem.translationPrice)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-800">
                    <span className="font-semibold text-gray-500">Délivrance :</span>
                    <span>{breakdown.deliveryName}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-800">
                    <span className="font-semibold text-gray-500">Délai :</span>
                    <span>{breakdown.urgencyName}</span>
                  </div>
                  {breakdown.legalizationPrice > 0 && (
                    <div className="flex justify-between items-center pb-2 border-b border-gray-200 dark:border-gray-800">
                      <span className="font-semibold text-gray-500">Légalisation :</span>
                      <span>
                        {breakdown.legalizationName} ({breakdown.numberOfDocuments} doc.)
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-500">Email client :</span>
                    <span className="font-medium">{mailClient}</span>
                  </div>
                </div>

                {allUploadedFiles.length > 0 && (
                  <div className="text-xs">
                    <span className="font-semibold text-gray-500 block mb-1">
                      Total pièces jointes ({allUploadedFiles.length}) :
                    </span>
                    <ul className="list-disc list-inside opacity-75 space-y-0.5">
                      {allUploadedFiles.map((f, i) => (
                        <li key={i} className="truncate">{f.name}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-8 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={goToPreviousStep}
                    className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-medium flex items-center gap-1.5"
                  >
                    <FaArrowLeft className="text-[10px]" />
                    <span>Modifier les options</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalizeOrder}
                    className="px-6 py-2.5 rounded-xl bg-[#ba1728] hover:bg-[#a01322] text-white font-semibold text-xs flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <span>Valider ma commande ({formatEuros(breakdown.totalPrice)})</span>
                    <FaArrowRight className="text-[10px]" />
                  </button>
                </div>
              </section>
            )}

          </div>

          {/* Colonne Latérale Droite (4/12) : Réassurance & Décompte discret */}
          <aside aria-label="Informations du cabinet" className="lg:col-span-4 sticky top-6 space-y-5">
            <div className={`p-5 rounded-2xl border shadow-xs ${isDarkMode ? "bg-gray-900/60 border-gray-800" : "bg-white border-gray-200"}`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 pb-2 border-b border-gray-100 dark:border-gray-800">
                {currentStep >= 3 && breakdown ? "Honoraires transparents" : "Prestation & Déontologie"}
              </h3>

              {currentStep < 3 || !breakdown ? (
                /* Présentation institutionnelle discrète pendant les étapes 1 et 2 */
                <div className="space-y-3.5 text-xs">
                  <div>
                    <span className="font-semibold block text-gray-900 dark:text-gray-100 mb-0.5">
                      Aicha Salhi
                    </span>
                    <p className="opacity-70 text-[11px] leading-relaxed">
                      Traductrice assermentée près la Cour d&apos;Appel de Dijon.
                    </p>
                  </div>
                  <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2 text-[11px] text-gray-500">
                    <div className="flex items-center gap-2">
                      <FaGavel className="text-[#8e8271] flex-shrink-0" />
                      <span>Sceau officiel et mention Ne Varietur</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaShieldAlt className="text-emerald-600 flex-shrink-0" />
                      <span>Secret professionnel et confidentialité absolue</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaLock className="text-gray-500 flex-shrink-0" />
                      <span>Paiement sécurisé Stripe à l&apos;étape finale</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Décompte clair et sobre lors des étapes 3 et 4 */
                <div className="space-y-2.5 text-xs">
                  {breakdown.items.map((docItem, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span className="text-gray-500 truncate">
                        {docItem.documentName} ({docItem.isFlatRate ? "Forfait" : `${docItem.numberOfPages} p.`})
                      </span>
                      <span className="font-semibold whitespace-nowrap">
                        {formatEuros(docItem.translationPrice)}
                      </span>
                    </div>
                  ))}

                  {breakdown.volumeDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Barème dégressif</span>
                      <span>- {formatEuros(breakdown.volumeDiscount)}</span>
                    </div>
                  )}

                  {breakdown.deliveryPrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Expédition postale</span>
                      <span>{formatEuros(breakdown.deliveryPrice)}</span>
                    </div>
                  )}

                  {breakdown.urgencyPrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Urgence Express</span>
                      <span>{formatEuros(breakdown.urgencyPrice)}</span>
                    </div>
                  )}

                  {breakdown.legalizationPrice > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">
                        Légalisation ({breakdown.numberOfDocuments} doc.)
                      </span>
                      <span>{formatEuros(breakdown.legalizationPrice)}</span>
                    </div>
                  )}

                  <div className="pt-3 mt-1 border-t border-gray-200 dark:border-gray-800 flex justify-between items-baseline">
                    <span className="font-bold text-xs text-gray-700 dark:text-gray-300">
                      Total net :
                    </span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      {formatEuros(breakdown.totalPrice)}
                    </span>
                  </div>
                  <span className="block text-[10px] text-gray-400 text-right">
                    TVA non applicable (art. 293 B CGI)
                  </span>
                </div>
              )}
            </div>

            <div className="text-[11px] text-gray-400 px-1 leading-relaxed text-center">
              Besoin d&apos;assistance ? Contactez le cabinet au{" "}
              <a href="tel:+33669151216" className="font-semibold underline">
                06 69 15 12 16
              </a>
            </div>
          </aside>

        </div>
      </main>
    </div>
  );
}

export default function Services() {
  return (
    <Suspense fallback={<div className="min-h-screen py-20 text-center text-xs opacity-50">Chargement...</div>}>
      <ServicesContent />
    </Suspense>
  );
}
