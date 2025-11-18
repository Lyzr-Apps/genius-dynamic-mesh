'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { FileText, Plus, Send, Search, Trash2, Upload, ChevronRight, X } from 'lucide-react'

// Types
interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: Array<{
    document: string
    page: number
    excerpt: string
  }>
  metadata?: {
    processing_time?: string
    documents_searched?: number
    chunks_retrieved?: number
    sources_used?: string[]
    timestamp?: string
  }
}

interface Document {
  id: string
  name: string
  pages: number
  uploadDate: string
  size: string
}

interface SearchSession {
  id: string
  title: string
  timestamp: string
  messages: Message[]
}

// Sample documents
const SAMPLE_DOCUMENTS: Document[] = [
  { id: '1', name: 'Research_Paper_2024.pdf', pages: 45, uploadDate: '2024-01-15', size: '2.3 MB' },
  { id: '2', name: 'Product_Manual.pdf', pages: 28, uploadDate: '2024-01-10', size: '1.8 MB' },
  { id: '3', name: 'Annual_Report_2023.pdf', pages: 52, uploadDate: '2024-01-08', size: '3.1 MB' },
  { id: '4', name: 'Technical_Specifications.pdf', pages: 36, uploadDate: '2024-01-05', size: '2.5 MB' }
]

// Sample conversations
const SAMPLE_CONVERSATIONS: SearchSession[] = [
  {
    id: 'session-1',
    title: 'Key Research Findings',
    timestamp: '2024-01-15 14:30',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'What are the key findings from the research?'
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content: 'The research identifies three major findings. First, semantic search performance improved by 23% through optimized embeddings [Research_Paper_2024.pdf, p.12]. Second, document retrieval latency decreased to 0.8 seconds on average [Research_Paper_2024.pdf, p.18]. Third, citation accuracy reached 94% when using multi-stage validation [Research_Paper_2024.pdf, p.24].',
        citations: [
          { document: 'Research_Paper_2024.pdf', page: 12, excerpt: 'semantic search performance improved by 23% through optimized embeddings' },
          { document: 'Research_Paper_2024.pdf', page: 18, excerpt: 'document retrieval latency decreased to 0.8 seconds on average' },
          { document: 'Research_Paper_2024.pdf', page: 24, excerpt: 'citation accuracy reached 94% when using multi-stage validation' }
        ],
        metadata: {
          processing_time: '1.2s',
          documents_searched: 4,
          chunks_retrieved: 8,
          sources_used: ['Research_Paper_2024.pdf'],
          timestamp: '2024-01-15T14:30:00Z'
        }
      }
    ]
  }
]

// Main App Component
export default function HomePage() {
  const [documents, setDocuments] = useState<Document[]>(SAMPLE_DOCUMENTS)
  const [sessions, setSessions] = useState<SearchSession[]>(SAMPLE_CONVERSATIONS)
  const [currentSessionId, setCurrentSessionId] = useState<string>(sessions[0]?.id || 'current')
  const [messages, setMessages] = useState<Message[]>(sessions[0]?.messages || [])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedCitation, setSelectedCitation] = useState<number>(0)
  const [currentMessage, setCurrentMessage] = useState<Message | null>(null)
  const [documentFilter, setDocumentFilter] = useState('')
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [isUploading, setIsUploading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    const timer = setTimeout(() => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
      }
    }, 100)
    return () => clearTimeout(timer)
  }, [messages])

  // Filter documents
  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(documentFilter.toLowerCase())
  )

  // Handle search
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: searchQuery
    }

    setMessages(prev => [...prev, userMessage])
    setSearchQuery('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: searchQuery,
          agent_id: '691c7205731731d9a93a85e2',
          conversation_history: messages
        })
      })

      const data = await response.json()

      if (data.success && data.response) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.response.answer || data.response,
          citations: data.response.citations,
          metadata: data.response.metadata
        }
        setMessages(prev => [...prev, assistantMessage])
      }
    } catch (error) {
      console.error('Search error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Error performing search. Please try again.'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle document upload
  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (!files) return

    setIsUploading(true)
    const fileArray = Array.from(files)

    for (let i = 0; i < fileArray.length; i++) {
      setUploadProgress(Math.round(((i + 1) / fileArray.length) * 100))
      await new Promise(resolve => setTimeout(resolve, 600))
    }

    // Add simulated documents
    const newDocs = fileArray.map((file, idx) => ({
      id: (documents.length + idx + 1).toString(),
      name: file.name,
      pages: Math.floor(Math.random() * 50) + 10,
      uploadDate: new Date().toISOString().split('T')[0],
      size: (Math.random() * 3 + 1).toFixed(1) + ' MB'
    }))

    setDocuments(prev => [...prev, ...newDocs])
    setShowUploadModal(false)
    setIsUploading(false)
    setUploadProgress(0)
  }

  // Delete document
  const handleDeleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id))
  }

  // Start new search
  const handleNewSearch = () => {
    const newSessionId = 'session-' + Date.now()
    const newSession: SearchSession = {
      id: newSessionId,
      title: 'New Search',
      timestamp: new Date().toLocaleString(),
      messages: []
    }
    setSessions(prev => [newSession, ...prev])
    setCurrentSessionId(newSessionId)
    setMessages([])
  }

  // View citation detail
  const handleViewCitation = (message: Message, citationIndex: number) => {
    setCurrentMessage(message)
    setSelectedCitation(citationIndex)
    setShowDetailModal(true)
  }

  const currentCitations = currentMessage?.citations || []
  const citationDisplay = currentCitations[selectedCitation]

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-gray-900">Knowledge Search</h1>
          </div>
          <Button onClick={handleNewSearch} className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            New Search
          </Button>
        </div>

        {/* Search History */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-xs font-semibold text-gray-500 uppercase">Recent Searches</p>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2">
              {sessions.map(session => (
                <button
                  key={session.id}
                  onClick={() => {
                    setCurrentSessionId(session.id)
                    setMessages(session.messages)
                  }}
                  className={`w-full text-left p-3 rounded-md mb-2 transition-colors ${
                    currentSessionId === session.id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900 truncate">{session.title}</p>
                  <p className="text-xs text-gray-500 mt-1">{session.timestamp}</p>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Documents Section */}
        <div className="border-t border-gray-200 flex flex-col h-80">
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-3">My Documents</p>
            <Input
              placeholder="Filter documents..."
              value={documentFilter}
              onChange={e => setDocumentFilter(e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2">
              {filteredDocuments.map(doc => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 p-2 mb-1 rounded-md hover:bg-gray-50 group"
                >
                  <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{doc.name}</p>
                    <p className="text-xs text-gray-500">{doc.pages} pages</p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="w-4 h-4 text-red-500 hover:text-red-700" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogTitle>Delete Document</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete {doc.name}? This action cannot be undone.
                      </AlertDialogDescription>
                      <div className="flex gap-2 justify-end">
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteDocument(doc.id)} className="bg-red-600 hover:bg-red-700">
                          Delete
                        </AlertDialogAction>
                      </div>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="p-3 border-t border-gray-200">
            <p className="text-xs text-gray-600 mb-2">
              {documents.length} documents, {documents.reduce((sum, d) => sum + d.pages, 0)} pages indexed
            </p>
            <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
              <Button
                onClick={() => setShowUploadModal(true)}
                variant="outline"
                className="w-full h-8 text-sm"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload PDFs
              </Button>
              <DialogContent>
                <DialogTitle>Upload Documents</DialogTitle>
                <DialogDescription>Select PDF files to add to your knowledge base</DialogDescription>
                <div className="space-y-4">
                  {!isUploading && (
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer bg-blue-50 hover:bg-blue-100 transition">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 text-blue-600 mb-2" />
                        <p className="text-sm text-gray-700">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PDF files only</p>
                      </div>
                      <input
                        type="file"
                        multiple
                        accept=".pdf"
                        onChange={handleDocumentUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                  {isUploading && (
                    <div className="space-y-2">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-600 text-center">Uploading... {uploadProgress}%</p>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Top Bar */}
        <div className="border-b border-gray-200 px-8 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {sessions.find(s => s.id === currentSessionId)?.title || 'New Search'}
          </h2>
        </div>

        {/* Messages Area */}
        <ScrollArea ref={scrollAreaRef} className="flex-1">
          <div className="max-w-3xl mx-auto w-full p-8">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-96 text-center">
                <Search className="w-12 h-12 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Start Searching Your Documents</h3>
                <p className="text-gray-600">Ask questions in natural language to search across your PDF knowledge base</p>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((message, idx) => (
                  <div key={message.id} className="space-y-2">
                    {message.role === 'user' ? (
                      <div className="flex justify-end">
                        <div className="bg-blue-600 text-white rounded-lg p-4 max-w-2xl">
                          <p className="text-sm">{message.content}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-start">
                        <Card className="bg-white border border-gray-200 p-4 max-w-2xl">
                          <p className="text-sm text-gray-900 whitespace-pre-wrap leading-relaxed">
                            {message.content}
                          </p>
                          {message.citations && message.citations.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap gap-2">
                              {message.citations.map((citation, cidx) => (
                                <button
                                  key={cidx}
                                  onClick={() => handleViewCitation(message, cidx)}
                                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded text-xs font-medium hover:bg-blue-100 transition-colors cursor-pointer"
                                >
                                  {citation.document}, p.{citation.page}
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          )}
                          {message.metadata && (
                            <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500 space-y-1">
                              <p>Processing time: {message.metadata.processing_time}</p>
                              <p>Documents searched: {message.metadata.documents_searched}</p>
                              <p>Chunks retrieved: {message.metadata.chunks_retrieved}</p>
                            </div>
                          )}
                        </Card>
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <Card className="bg-gray-100 p-4 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
                        </div>
                        <span className="text-sm text-gray-600">Searching documents...</span>
                      </div>
                    </Card>
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-gray-200 px-8 py-4 bg-white">
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto w-full">
            <div className="flex gap-3">
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Ask anything from your documents..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={isLoading || !searchQuery.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Citation Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-4xl h-96">
          <DialogTitle>Citation Source</DialogTitle>
          <DialogDescription>
            {currentMessage?.citations && currentCitations.length > 0 && (
              <>
                {citationDisplay?.document}, page {citationDisplay?.page}
              </>
            )}
          </DialogDescription>
          <div className="grid grid-cols-2 gap-6 mt-4">
            {/* Answer */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-gray-900">Answer</h3>
              <Card className="p-3 bg-blue-50 border-blue-200 h-64 overflow-auto">
                <p className="text-xs text-gray-900 leading-relaxed">{currentMessage?.content}</p>
              </Card>
            </div>

            {/* Source Preview */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-gray-900">Source</h3>
              <Card className="p-3 bg-gray-50 border-gray-200 h-64 overflow-auto">
                {citationDisplay ? (
                  <div className="text-xs text-gray-700 space-y-3 leading-relaxed">
                    <div className="bg-yellow-100 border border-yellow-300 rounded p-2">
                      <p className="font-medium text-yellow-900">{citationDisplay.excerpt}</p>
                    </div>
                    <div className="text-gray-600">
                      <p className="font-medium mb-1">Source Context:</p>
                      <p>This excerpt is from {citationDisplay.document}, page {citationDisplay.page}. The information has been extracted and cited to ensure accuracy and traceability in your research.</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">No source available</p>
                )}
              </Card>
            </div>
          </div>

          {/* Navigation */}
          {currentCitations.length > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-600">
                Citation {selectedCitation + 1} of {currentCitations.length}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSelectedCitation(prev =>
                      prev === 0 ? currentCitations.length - 1 : prev - 1
                    )
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSelectedCitation(prev =>
                      prev === currentCitations.length - 1 ? 0 : prev + 1
                    )
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
