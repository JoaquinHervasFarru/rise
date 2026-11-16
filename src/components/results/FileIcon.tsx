import { File, FileArchive, FileAudio, FileImage, FileText, FileVideo, Folder } from 'lucide-react'
import type { FoundFile } from '@/types'

const byCategory = {
  image: { icon: FileImage, color: 'text-cat-image' },
  video: { icon: FileVideo, color: 'text-cat-video' },
  audio: { icon: FileAudio, color: 'text-cat-audio' },
  document: { icon: FileText, color: 'text-cat-document' },
  archive: { icon: FileArchive, color: 'text-cat-archive' },
  other: { icon: File, color: 'text-cat-other' },
}

export function FileIcon({ file, size = 16 }: { file: Pick<FoundFile, 'isDir' | 'category'>; size?: number }) {
  if (file.isDir) return <Folder size={size} className="shrink-0 text-accent" />
  const { icon: Icon, color } = byCategory[file.category ?? 'other']
  return <Icon size={size} className={`shrink-0 ${color}`} />
}
