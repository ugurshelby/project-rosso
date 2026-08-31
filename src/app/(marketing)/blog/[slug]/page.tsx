import { permanentRedirect } from 'next/navigation'

export default function BlogPostPage() {
  permanentRedirect('/login')
}
