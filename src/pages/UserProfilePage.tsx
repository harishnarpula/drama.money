import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CameraIcon, ExternalLinkIcon, FilmReelIcon } from '../components/Icons'
import { FollowButton } from '../components/FollowButton'
import { api, ApiError } from '../services/api'
import type { ContentCreator, PostResponse, ReelResponse } from '../services/api'

type ProfileTab = 'posts' | 'reels'
type MediaErrors = Partial<Record<ProfileTab, string>>

function mediaErrorMessage(cause: unknown, kind: ProfileTab) {
  if (cause instanceof ApiError && cause.status === 404) {
    return `The creator ${kind} endpoint is not available on the deployed backend yet.`
  }
  return cause instanceof Error ? cause.message : `Could not load this creator's ${kind}.`
}

export default function UserProfilePage() {
  const { userId = '' } = useParams()
  const [creator, setCreator] = useState<ContentCreator | null>(null)
  const [posts, setPosts] = useState<PostResponse[]>([])
  const [reels, setReels] = useState<ReelResponse[]>([])
  const [postPage, setPostPage] = useState(0)
  const [reelPage, setReelPage] = useState(0)
  const [postsLast, setPostsLast] = useState(true)
  const [reelsLast, setReelsLast] = useState(true)
  const [postCount, setPostCount] = useState(0)
  const [tab, setTab] = useState<ProfileTab>('posts')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [mediaErrors, setMediaErrors] = useState<MediaErrors>({})

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
      setCreator(null)
      setPosts([])
      setReels([])
      setPostCount(0)
      setMediaErrors({})
    })

    api.users.getProfile(userId).then((profile) => {
      if (active) setCreator(profile)
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load this creator profile.')
    }).finally(() => {
      if (active) setLoading(false)
    })

    void Promise.allSettled([
      api.users.getProfilePosts(userId, 0, 20),
      api.users.getProfileReels(userId, 0, 20),
    ]).then(([postResult, reelResult]) => {
      if (!active) return
      if (postResult.status === 'fulfilled') {
        setPosts(postResult.value.content)
        setPostCount(postResult.value.totalElements ?? postResult.value.content.length)
        setPostsLast(postResult.value.last)
        setPostPage(0)
      } else {
        setPosts([])
        setPostsLast(true)
        setMediaErrors((current) => ({ ...current, posts: mediaErrorMessage(postResult.reason, 'posts') }))
      }
      if (reelResult.status === 'fulfilled') {
        setReels(reelResult.value.content)
        setReelsLast(reelResult.value.last)
        setReelPage(0)
      } else {
        setReels([])
        setReelsLast(true)
        setMediaErrors((current) => ({ ...current, reels: mediaErrorMessage(reelResult.reason, 'reels') }))
      }
    })
    return () => { active = false }
  }, [userId])

  async function loadMore() {
    if (loadingMore) return
    setLoadingMore(true)
    setError('')
    try {
      if (tab === 'posts') {
        const next = postPage + 1
        const page = await api.users.getProfilePosts(userId, next, 20)
        setPosts((current) => [...new Map([...current, ...page.content].map((item) => [item.id, item])).values()])
        setPostPage(next)
        setPostsLast(page.last)
      } else {
        const next = reelPage + 1
        const page = await api.users.getProfileReels(userId, next, 20)
        setReels((current) => [...new Map([...current, ...page.content].map((item) => [item.id, item])).values()])
        setReelPage(next)
        setReelsLast(page.last)
      }
    } catch (cause) {
      setMediaErrors((current) => ({ ...current, [tab]: mediaErrorMessage(cause, tab) }))
    } finally {
      setLoadingMore(false)
    }
  }

  if (loading) return <ProfileSkeleton />

  if (!creator) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-4 py-10 sm:px-8">
        <Link to="/app/search" className="inline-flex items-center gap-2 text-sm font-bold text-[#24372C]"><ArrowLeft className="size-4" />Back to search</Link>
        <p role="alert" className="mt-6 rounded-2xl border border-[#EAC5C0] bg-[#FFF4F2] p-6 text-sm text-[#842B24]">{error || 'Creator not found.'}</p>
      </div>
    )
  }

  const name = [creator.firstName, creator.lastName].filter(Boolean).join(' ') || creator.username
  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const items = tab === 'posts' ? posts : reels
  const isLast = tab === 'posts' ? postsLast : reelsLast
  const tabError = mediaErrors[tab]

  return (
    <div className="mx-auto w-full max-w-[980px] px-4 pt-6 pb-20 sm:px-8 sm:pt-10">
      <Link to="/app/search" className="inline-flex items-center gap-2 text-sm font-bold text-[#536057] hover:text-[#24372C]"><ArrowLeft className="size-4" />Back to search</Link>
      <section className="mt-5 rounded-3xl border border-[#D8D2C8] bg-[#FBFAF6] p-5 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left">
          <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-[#24372C] text-2xl font-black text-white ring-4 ring-white shadow-md sm:size-28">
            {creator.profileUrl ? <img src={creator.profileUrl} alt={`${name}'s profile`} className="size-full object-cover" /> : initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-3 text-center sm:justify-between sm:text-left">
              <div className="min-w-0 flex-1 basis-48"><h1 className="break-words text-2xl font-black tracking-tight text-[#17251D] sm:text-3xl">{name}</h1><p className="mt-1 text-sm text-[#657067]">@{creator.username}</p></div>
              <FollowButton creator={creator} />
            </div>
            {creator.bio && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-[#46534B]">{creator.bio}</p>}
            <div className="mt-4 flex justify-center gap-6 text-sm sm:justify-start"><span><strong className="text-[#1E2A23]">{postCount}</strong> <span className="text-[#657067]">posts</span></span><span><strong className="text-[#1E2A23]">{reels.length}{!reelsLast ? '+' : ''}</strong> <span className="text-[#657067]">reels</span></span></div>
            {!!creator.socialLinks?.length && <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">{creator.socialLinks.map((link) => <a key={`${link.platform}-${link.url}`} href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D2C8] bg-white px-3 py-1.5 text-xs font-bold text-[#24372C] hover:bg-[#F1EEE7]"><span>{link.title || link.platform}</span><ExternalLinkIcon className="size-3.5" /></a>)}</div>}
          </div>
        </div>
      </section>

      <nav aria-label="Creator content" className="mt-6 flex border-b border-[#D8D2C8]">
        <TabButton active={tab === 'posts'} onClick={() => setTab('posts')}><CameraIcon className="size-4" />POSTS</TabButton>
        <TabButton active={tab === 'reels'} onClick={() => setTab('reels')}><FilmReelIcon className="size-4" />REELS</TabButton>
      </nav>

      {tabError && <p role="alert" className="mt-5 rounded-xl border border-[#EAC5C0] bg-[#FFF4F2] p-4 text-sm text-[#842B24]">{tabError} The profile details are still available.</p>}
      {!tabError && items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#D8D2C8] bg-white p-10 text-center text-sm text-[#657067]">This creator has no published {tab} yet.</div>
      ) : !tabError && tab === 'posts' ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">{posts.map((post) => <PostCard key={post.id} post={post} />)}</div>
      ) : !tabError ? (
        <div className="mt-6 grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-4">{reels.map((reel) => <ReelCard key={reel.id} reel={reel} />)}</div>
      ) : null}
      {!tabError && !isLast && <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className="mx-auto mt-6 block rounded-xl border border-[#24372C] bg-white px-5 py-2.5 text-sm font-bold text-[#24372C] disabled:opacity-60">{loadingMore ? 'Loading…' : `Load more ${tab}`}</button>}
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" onClick={onClick} className={`flex h-12 flex-1 items-center justify-center gap-2 border-b-2 text-xs font-black tracking-wider ${active ? 'border-[#24372C] text-[#24372C]' : 'border-transparent text-[#657067]'}`}>{children}</button>
}

function PostCard({ post }: { post: PostResponse }) {
  const cover = [...post.images].sort((a, b) => a.displayOrder - b.displayOrder)[0]
  if (!cover) return null
  return <article className="overflow-hidden rounded-xl border border-[#E1DDD4] bg-white"><img src={cover.imageUrl} alt={post.caption || 'Creator post'} loading="lazy" className="aspect-square w-full object-cover" /><div className="p-3">{post.caption && <p className="line-clamp-2 text-sm text-[#24372C]">{post.caption}</p>}<p className="mt-2 text-xs text-[#657067]">{post.likesCount ?? 0} likes · {post.commentsCount ?? 0} comments</p></div></article>
}

function ReelCard({ reel }: { reel: ReelResponse }) {
  return <article className="overflow-hidden rounded-xl border border-[#E1DDD4] bg-[#17251D] text-white"><video src={reel.videoUrl} poster={reel.coverUrl || undefined} controls preload="metadata" className="aspect-[9/16] w-full bg-black object-contain" /><div className="p-3">{reel.caption && <p className="line-clamp-2 text-sm">{reel.caption}</p>}<p className="mt-2 text-xs text-white/70">{reel.likesCount ?? 0} likes · {reel.commentsCount ?? 0} comments</p></div></article>
}

function ProfileSkeleton() {
  return <div className="mx-auto w-full max-w-[980px] animate-pulse px-4 py-10 sm:px-8"><div className="h-4 w-28 rounded bg-[#DCE2DC]" /><div className="mt-5 flex gap-5 rounded-3xl border border-[#D8D2C8] bg-white p-8"><div className="size-24 rounded-full bg-[#DCE2DC]" /><div className="flex-1 space-y-3"><div className="h-7 w-48 rounded bg-[#DCE2DC]" /><div className="h-4 w-28 rounded bg-[#E7E9E5]" /><div className="h-4 max-w-lg rounded bg-[#E7E9E5]" /></div></div></div>
}
