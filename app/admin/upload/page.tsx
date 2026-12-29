'use client'

import { PageHeader } from '@/components/ui'
import { adminFetch } from '@/lib/admin-fetch'
import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useRouter } from 'next/navigation'

import toast from 'react-hot-toast'

interface UploadedStudent {
  id: string
  name: string
  email: string
  student_id?: string
  data?: string
  extra_info?: string
}

export default function UploadStudentsPage() {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadedStudents, setUploadedStudents] = useState<UploadedStudent[]>([])
  const router = useRouter()

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (file) {
      setFile(file)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    multiple: false
  })

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await adminFetch('/api/admin/upload-students', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const contentType = response.headers.get('content-type')
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json()
          throw new Error(errorData.detail || 'Upload failed')
        } else {
          const errorText = await response.text()
          console.error('Non-JSON response:', errorText)
          throw new Error(`Server error: ${response.status} ${response.statusText}`)
        }
      }

      const result = await response.json()
      setUploadedStudents(Array.isArray(result.students) ? result.students : [])
      toast.success(result.message || 'Students uploaded successfully!')
      
      // Redirect to students page after successful upload
      setTimeout(() => {
        router.push('/admin/students')
      }, 2000)

    } catch (error) {
      console.error('Upload error:', error)
      const message = error instanceof Error ? error.message : String(error)
      toast.error(`Failed to upload students: ${message}`)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader back={{ href: '/admin/students', label: 'students' }} title="Upload students" />

      <div className="panel space-y-4 p-6">
        <div
          {...getRootProps()}
          className={`cursor-pointer rounded-md border-2 border-dashed p-10 text-center ${isDragActive ? 'border-primary-600 bg-primary-50' : 'border-line hover:border-ink'}`}
        >
          <input {...getInputProps()} />
          <p className="text-lg font-bold">{file ? file.name : 'Drop an Excel file here'}</p>
          <p className="hint">{file ? `${(file.size / 1024).toFixed(1)} KB. Click to choose another.` : 'or click to choose one (.xlsx or .xls)'}</p>
        </div>
        {file && (
          <div className="flex justify-end gap-2">
            <button onClick={() => setFile(null)} className="btn-secondary">Remove file</button>
            <button onClick={handleUpload} disabled={uploading} className="btn-primary">{uploading ? 'Uploading…' : 'Upload students'}</button>
          </div>
        )}
      </div>

      <section>
        <h2 className="mb-3">What the file needs</h2>
        <div className="table-wrap">
          <table className="table !min-w-0">
            <thead><tr><th>Column heading</th><th>Needed</th><th>Holds</th></tr></thead>
            <tbody>
              <tr><td className="font-bold">name</td><td>Yes</td><td>Full name</td></tr>
              <tr><td className="font-bold">email</td><td>Yes</td><td>Where quiz links are sent</td></tr>
              <tr><td className="font-bold">student_id</td><td>No</td><td>Registration number</td></tr>
              <tr><td className="font-bold">data</td><td>No</td><td>Any note, such as section</td></tr>
            </tbody>
          </table>
        </div>
        <p className="hint">Put the headings in the first row. Students whose email is already listed are skipped.</p>
      </section>

      {uploadedStudents.length > 0 && (
        <p role="status" className="rounded-md bg-pass-soft p-4 font-bold text-pass">
          Added {uploadedStudents.length} students. Opening the student list…
        </p>
      )}
    </div>
  )
}
