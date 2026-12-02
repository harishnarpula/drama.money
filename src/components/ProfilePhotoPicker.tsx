import { useRef, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { CameraIcon } from './Icons'

const photoTypes = ['image/jpeg', 'image/png']
const maxProfilePhotoBytes = 10 * 1024 * 1024

function fileSizeMb(bytes: number) {
  return (bytes / 1_000_000).toFixed(1)
}

export default function ProfilePhotoPicker({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  const { profile, uploadProfilePhoto } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [failedUrl, setFailedUrl] = useState<string>()
  const photoUrl = profile.photoUrl !== failedUrl ? profile.photoUrl : undefined
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('') || 'DM'

  async function upload(file: File) {
    if (uploading) return
    setSuccess('')
    if (!file.size) {
      setError('The selected image is empty. Choose another JPG or PNG file.')
      return
    }
    if (!photoTypes.includes(file.type)) {
      setError('Unsupported file type. Profile photos must be JPG or PNG images.')
      return
    }
    if (file.size > maxProfilePhotoBytes) {
      setError(`This image is ${fileSizeMb(file.size)} MB. Profile photos must be 10 MB or smaller.`)
      return
    }
    setError('')
    setUploading(true)
    try {
      await uploadProfilePhoto(file)
      setFailedUrl(undefined)
      setSuccess('Profile photo updated.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not upload the profile photo.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={`flex max-w-48 shrink-0 flex-col items-center gap-2 text-center ${compactOnMobile ? 'max-[680px]:max-w-20' : ''}`}>
      <button type="button" aria-label="Upload profile photo" disabled={uploading} className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24372C] disabled:cursor-wait" onClick={() => inputRef.current?.click()}>
        <span className={`flex items-center justify-center overflow-hidden rounded-full border-4 border-white bg-linear-to-br from-[#6F836F] to-[#24372C] font-bold text-white shadow-md ring-1 ring-[#D8D2C8] ${compactOnMobile ? 'size-20 text-xl sm:size-28 sm:text-2xl' : 'size-24 text-2xl sm:size-28'}`}>
          {photoUrl ? <img src={photoUrl} alt="" className="size-full object-cover" onError={() => setFailedUrl(photoUrl)} /> : initials}
        </span>
        <span aria-hidden="true" className={`absolute -right-1 bottom-0 grid place-items-center rounded-full bg-[#24372C] text-white ring-2 ring-white group-hover:bg-[#355642] ${compactOnMobile ? 'size-8 sm:size-10' : 'size-10'}`}>
          {uploading ? <span className="size-4 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin" /> : <CameraIcon className="size-5" />}
        </span>
      </button>
      <input ref={inputRef} hidden type="file" accept={photoTypes.join(',')} disabled={uploading} onChange={(event) => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void upload(file)
      }} />
      {error && <p role="alert" className="text-xs font-medium text-[#842B24] [overflow-wrap:anywhere]">{error}</p>}
      <div role="status" className="text-xs font-medium text-[#355642] empty:hidden">{uploading ? 'Uploading photo…' : success}</div>
    </div>
  )
}
