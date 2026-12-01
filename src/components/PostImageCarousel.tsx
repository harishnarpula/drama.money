import { useRef, useState } from 'react'
import type { PostResponse } from '../services/api'
import { ArrowLeft, ChevronRight } from './Icons'

const navClass = 'absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-[#172D25] text-white shadow-md ring-1 ring-white/60 enabled:hover:bg-[#355642] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-45'

export default function PostImageCarousel({ images, className, onCoverLoad, eager = false, onRemove, matchHeightOnWide = false }: {
  images: PostResponse['images']
  className?: string
  onCoverLoad?: (image: HTMLImageElement) => void
  eager?: boolean
  onRemove?: (index: number) => void
  matchHeightOnWide?: boolean
}) {
  const carouselRef = useRef<HTMLDivElement>(null)
  const [activeImage, setActiveImage] = useState(0)
  const index = Math.max(0, Math.min(activeImage, images.length - 1))
  if (!images.length) return null

  function moveImage(direction: number) {
    const carousel = carouselRef.current
    const nextImage = carousel?.children[index + direction]
    if (carousel && nextImage instanceof HTMLElement) carousel.scrollTo({ left: nextImage.offsetLeft })
  }

  return (
    <figure className={`${className ?? ''} ${matchHeightOnWide ? 'min-[900px]:flex min-[900px]:flex-col' : ''}`}>
      <div className={`relative ${matchHeightOnWide ? 'min-[900px]:min-h-0 min-[900px]:flex-1' : ''}`}>
        <div ref={carouselRef} role="group" aria-label="Post images" tabIndex={images.length > 1 ? 0 : undefined}
          className={`relative flex aspect-[var(--post-image-ratio)] max-h-[var(--post-image-height)] w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden ${matchHeightOnWide ? 'min-[900px]:h-full min-[900px]:min-h-[220px] min-[900px]:max-h-none min-[900px]:aspect-auto' : ''}`}
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget
            if (clientWidth > 0) setActiveImage(Math.round(scrollLeft / clientWidth))
          }}>
          {images.map((image, imageIndex) => (
            <div key={image.id} aria-hidden={imageIndex !== index} className="h-full w-full shrink-0 snap-start">
              <img className="block size-full object-contain" src={image.imageUrl} loading={eager && imageIndex <= 1 ? 'eager' : 'lazy'} draggable={false} alt={`Post image ${imageIndex + 1} of ${images.length}`} onLoad={imageIndex === 0 && onCoverLoad ? (event) => onCoverLoad(event.currentTarget) : undefined} />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button type="button" aria-label="Previous image" className={`${navClass} left-2`} disabled={index === 0} onClick={() => moveImage(-1)}><ArrowLeft className="size-5" /></button>
            <button type="button" aria-label="Next image" className={`${navClass} right-2`} disabled={index === images.length - 1} onClick={() => moveImage(1)}><ChevronRight className="size-5" /></button>
          </>
        )}
        {onRemove && (
          <button
            type="button"
            aria-label={`Remove image ${index + 1}`}
            className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-[#172D25]/90 text-xl leading-none text-white shadow-lg ring-1 ring-white/50 transition hover:scale-105 hover:bg-[#842B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => onRemove(index)}
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      {images.length > 1 && <figcaption className="border-t border-[#EAE7DF] bg-white p-2 text-center text-xs font-semibold" aria-live="polite">Image {index + 1} of {images.length}</figcaption>}
    </figure>
  )
}
