// Type definitions for contractor analysis

export interface ContractorInfo {
  id: string
  name: string
  company?: string
  email?: string
  phone?: string
  qualifications: string[]
  certifications: Certification[]
  experience?: string
  rates?: string
  complianceStatus: "compliant" | "non-compliant" | "pending-review"
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface Certification {
  name: string
  issuer?: string
  issueDate?: string
  expiryDate?: string
  verified: boolean
}

export interface DocumentMetadata {
  id: string
  filename: string
  fileType: "pdf" | "eml" | "msg" | "txt"
  fileSize: number
  uploadDate: Date
  status: "pending" | "processing" | "completed" | "error"
  contractorId?: string
  extractedData?: Partial<ContractorInfo>
  errorMessage?: string
}

export interface CrossReferenceItem {
  id: string
  name: string
  description?: string
  type: "requirement" | "approved-list" | "standard" | "other"
  content: string | Record<string, any>
  fileType?: "pdf" | "json" | "csv" | "txt"
  uploadDate: Date
  updatedAt: Date
}

export interface AnalysisResult {
  contractorId: string
  crossReferenceId: string
  matchScore: number // 0-100
  matchedCriteria: string[]
  unmatchedCriteria: string[]
  recommendations: string[]
  complianceStatus: "compliant" | "non-compliant" | "partial"
  analyzedAt: Date
}

export interface DashboardStats {
  totalContractors: number
  pendingReviews: number
  compliantContractors: number
  nonCompliantContractors: number
  recentUploads: number
  totalDocuments: number
}
