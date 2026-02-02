// Local storage utilities for contractor data

import {
  ContractorInfo,
  DocumentMetadata,
  CrossReferenceItem,
  AnalysisResult,
} from "@/lib/types/contractor"

const STORAGE_KEYS = {
  CONTRACTORS: "contractors",
  DOCUMENTS: "documents",
  CROSS_REFERENCES: "crossReferences",
  ANALYSIS_RESULTS: "analysisResults",
} as const

// Helper to safely parse JSON from localStorage
function getFromStorage<T>(key: string): T[] {
  if (typeof window === "undefined") return []
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : []
  } catch (error) {
    console.error(`Error reading from localStorage key ${key}:`, error)
    return []
  }
}

// Helper to safely save JSON to localStorage
function saveToStorage<T>(key: string, data: T[]): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error(`Error saving to localStorage key ${key}:`, error)
  }
}

// Contractors
export function getContractors(): ContractorInfo[] {
  return getFromStorage<ContractorInfo>(STORAGE_KEYS.CONTRACTORS)
}

export function saveContractor(contractor: ContractorInfo): void {
  const contractors = getContractors()
  const index = contractors.findIndex((c) => c.id === contractor.id)
  if (index >= 0) {
    contractors[index] = contractor
  } else {
    contractors.push(contractor)
  }
  saveToStorage(STORAGE_KEYS.CONTRACTORS, contractors)
}

export function deleteContractor(id: string): void {
  const contractors = getContractors().filter((c) => c.id !== id)
  saveToStorage(STORAGE_KEYS.CONTRACTORS, contractors)
}

// Documents
export function getDocuments(): DocumentMetadata[] {
  return getFromStorage<DocumentMetadata>(STORAGE_KEYS.DOCUMENTS)
}

export function saveDocument(document: DocumentMetadata): void {
  const documents = getDocuments()
  const index = documents.findIndex((d) => d.id === document.id)
  if (index >= 0) {
    documents[index] = document
  } else {
    documents.push(document)
  }
  saveToStorage(STORAGE_KEYS.DOCUMENTS, documents)
}

export function deleteDocument(id: string): void {
  const documents = getDocuments().filter((d) => d.id !== id)
  saveToStorage(STORAGE_KEYS.DOCUMENTS, documents)
}

// Cross-References
export function getCrossReferences(): CrossReferenceItem[] {
  return getFromStorage<CrossReferenceItem>(STORAGE_KEYS.CROSS_REFERENCES)
}

export function saveCrossReference(reference: CrossReferenceItem): void {
  const references = getCrossReferences()
  const index = references.findIndex((r) => r.id === reference.id)
  if (index >= 0) {
    references[index] = reference
  } else {
    references.push(reference)
  }
  saveToStorage(STORAGE_KEYS.CROSS_REFERENCES, references)
}

export function deleteCrossReference(id: string): void {
  const references = getCrossReferences().filter((r) => r.id !== id)
  saveToStorage(STORAGE_KEYS.CROSS_REFERENCES, references)
}

// Analysis Results
export function getAnalysisResults(): AnalysisResult[] {
  return getFromStorage<AnalysisResult>(STORAGE_KEYS.ANALYSIS_RESULTS)
}

export function saveAnalysisResult(result: AnalysisResult): void {
  const results = getAnalysisResults()
  results.push(result)
  saveToStorage(STORAGE_KEYS.ANALYSIS_RESULTS, results)
}

export function clearAllData(): void {
  if (typeof window === "undefined") return
  Object.values(STORAGE_KEYS).forEach((key) => {
    localStorage.removeItem(key)
  })
}
