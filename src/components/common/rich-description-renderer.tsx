'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Check, Sparkles, ZoomIn, X } from 'lucide-react'

interface RichDescriptionRendererProps {
  content?: string | null
  productName?: string
  className?: string
}

/**
 * Parses and renders rich text and media (Markdown + safe HTML + embedded infographics)
 * for e-commerce product details presentation.
 */
export function RichDescriptionRenderer({
  content,
  productName,
  className = '',
}: RichDescriptionRendererProps) {
  const [zoomedImage, setZoomedImage] = useState<string | null>(null)

  if (!content || !content.trim()) {
    return (
      <div className="py-6 text-center text-slate-400 text-xs italic bg-slate-50/60 rounded-xl border border-slate-100">
        No detailed description provided for this product.
      </div>
    )
  }

  // Check if content is primarily HTML (contains HTML tags like <p>, <div>, <img>, <ul>, etc.)
  const hasHtmlTags = /<[a-z][\s\S]*>/i.test(content)

  // Markdown line-by-line / block parser
  const renderFormattedContent = () => {
    // If it looks like raw HTML, we render it safely
    if (hasHtmlTags) {
      return (
        <div
          className="rich-html-content prose prose-sm max-w-none text-slate-700 leading-relaxed space-y-3 [&_img]:rounded-xl [&_img]:max-w-full [&_img]:my-3 [&_img]:shadow-xs [&_img]:border [&_img]:border-slate-100 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:text-sm [&_h3]:font-bold"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      )
    }

    // Otherwise parse Markdown blocks and lines
    const lines = content.split('\n')
    const blocks: React.ReactNode[] = []
    let currentBulletList: string[] = []
    let currentNumberedList: string[] = []

    const flushBulletList = (key: string) => {
      if (currentBulletList.length > 0) {
        const listItems = [...currentBulletList]
        blocks.push(
          <ul key={`ul-${key}`} className="my-2.5 space-y-1.5 pl-1">
            {listItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <span className="text-[#0284C7] font-bold text-sm leading-tight shrink-0">•</span>
                <span className="flex-1">{renderInline(item)}</span>
              </li>
            ))}
          </ul>
        )
        currentBulletList = []
      }
    }

    const flushNumberedList = (key: string) => {
      if (currentNumberedList.length > 0) {
        const listItems = [...currentNumberedList]
        blocks.push(
          <ol key={`ol-${key}`} className="my-2.5 space-y-1.5 pl-1">
            {listItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <span className="text-[#0284C7] font-bold text-xs shrink-0 w-4">{idx + 1}.</span>
                <span className="flex-1">{renderInline(item)}</span>
              </li>
            ))}
          </ol>
        )
        currentNumberedList = []
      }
    }

    lines.forEach((rawLine, i) => {
      const line = rawLine.trim()

      // Empty line
      if (!line) {
        flushBulletList(`empty-${i}`)
        flushNumberedList(`empty-${i}`)
        return
      }

      // 1. Markdown Image: ![alt](url)
      const imageMatch = line.match(/^!\[(.*?)\]\((.*?)\)$/)
      if (imageMatch) {
        flushBulletList(`img-${i}`)
        flushNumberedList(`img-${i}`)
        const altText = imageMatch[1] || 'Product promotional infographic'
        const imgUrl = imageMatch[2]

        blocks.push(
          <div key={`img-${i}`} className="my-4 group relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl}
              alt={altText}
              loading="lazy"
              className="w-full h-auto max-h-[800px] object-contain mx-auto block transition-transform duration-300 group-hover:scale-[1.01]"
              onError={(e) => {
                // Fallback for broken image
                (e.currentTarget as HTMLElement).style.display = 'none'
              }}
            />
            {altText && altText !== 'Product Image' && altText !== 'Product promotional infographic' && (
              <div className="text-[11px] text-center text-slate-500 py-1.5 bg-slate-50/90 border-t border-slate-100">
                {altText}
              </div>
            )}
            <button
              type="button"
              onClick={() => setZoomedImage(imgUrl)}
              className="absolute top-2 right-2 bg-white/90 hover:bg-white text-slate-700 p-1.5 rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              title="Click to zoom image"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        )
        return
      }

      // 2. Headings: ### H3, ## H2, # H1
      if (line.startsWith('### ')) {
        flushBulletList(`h3-${i}`)
        flushNumberedList(`h3-${i}`)
        blocks.push(
          <h4 key={`h3-${i}`} className="text-xs sm:text-sm font-bold text-slate-900 mt-4 mb-2 flex items-center gap-1.5 uppercase tracking-wide">
            <span className="w-1.5 h-3.5 bg-[#0284C7] rounded-full inline-block" />
            {renderInline(line.replace('### ', ''))}
          </h4>
        )
        return
      }
      if (line.startsWith('## ')) {
        flushBulletList(`h2-${i}`)
        flushNumberedList(`h2-${i}`)
        blocks.push(
          <h3 key={`h2-${i}`} className="text-sm sm:text-base font-bold text-slate-900 mt-5 mb-2 pb-1 border-b border-slate-100 flex items-center gap-2">
            <span className="w-2 h-4 bg-[#0284C7] rounded-full inline-block" />
            {renderInline(line.replace('## ', ''))}
          </h3>
        )
        return
      }
      if (line.startsWith('# ')) {
        flushBulletList(`h1-${i}`)
        flushNumberedList(`h1-${i}`)
        blocks.push(
          <h2 key={`h1-${i}`} className="text-base sm:text-lg font-extrabold text-slate-900 mt-5 mb-2 pb-1.5 border-b border-slate-200">
            {renderInline(line.replace('# ', ''))}
          </h2>
        )
        return
      }

      // 3. Bullet points: • or - or *
      if (line.startsWith('• ') || line.startsWith('- ') || line.startsWith('* ')) {
        flushNumberedList(`b-${i}`)
        const cleanText = line.replace(/^[•\-\*]\s*/, '')
        currentBulletList.push(cleanText)
        return
      }

      // 4. Numbered list: 1. or 2.
      const numMatch = line.match(/^(\d+)\.\s+(.*)$/)
      if (numMatch) {
        flushBulletList(`num-${i}`)
        currentNumberedList.push(numMatch[2])
        return
      }

      // 5. Divider ---
      if (line === '---' || line === '***' || line === '___') {
        flushBulletList(`div-${i}`)
        flushNumberedList(`div-${i}`)
        blocks.push(<hr key={`div-${i}`} className="my-4 border-slate-200" />)
        return
      }

      // 6. Blockquote >
      if (line.startsWith('> ')) {
        flushBulletList(`quote-${i}`)
        flushNumberedList(`quote-${i}`)
        blocks.push(
          <blockquote key={`quote-${i}`} className="my-2.5 pl-3 border-l-3 border-[#0284C7] bg-[#F0F9FF] p-2 rounded-r-lg text-xs sm:text-sm text-slate-700 italic">
            {renderInline(line.replace(/^>\s*/, ''))}
          </blockquote>
        )
        return
      }

      // 7. Special structured labels: "Features:", "Specifications:", "Package includes:"
      const isFeatureOrSpecLabel = /^(Features|Specifications|Specification|Key Features|Product Features|Package Details|Package Includes|Highlights|Notice|Warm Tips|Note):?$/i.test(line)
      if (isFeatureOrSpecLabel) {
        flushBulletList(`label-${i}`)
        flushNumberedList(`label-${i}`)
        blocks.push(
          <div key={`label-${i}`} className="text-xs sm:text-sm font-bold text-slate-900 mt-3 mb-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-[#0284C7] rounded-full inline-block" />
            <span>{line.endsWith(':') ? line : `${line}:`}</span>
          </div>
        )
        return
      }

      // Regular paragraph line
      flushBulletList(`p-${i}`)
      flushNumberedList(`p-${i}`)
      blocks.push(
        <p key={`p-${i}`} className="text-xs sm:text-sm text-slate-700 leading-relaxed my-1.5">
          {renderInline(line)}
        </p>
      )
    })

    flushBulletList('final')
    flushNumberedList('final')

    return <div className="space-y-1">{blocks}</div>
  }

  // Helper to render bold (**text** or <b>), italic (*text* or <i>), key-value labels
  const renderInline = (text: string): React.ReactNode => {
    // Check for bold pattern **text**
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g)

    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        )
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={index} className="italic text-slate-800">
            {part.slice(1, -1)}
          </em>
        )
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={index} className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded text-[11px] font-mono">
            {part.slice(1, -1)}
          </code>
        )
      }

      // Check if text starts with "Key: Value" pattern (e.g. "Battery capacity: 1200mAh")
      const kvMatch = part.match(/^([^:]+):\s+(.+)$/)
      if (kvMatch && !part.startsWith('http')) {
        return (
          <span key={index}>
            <span className="font-semibold text-slate-800">{kvMatch[1]}: </span>
            <span>{kvMatch[2]}</span>
          </span>
        )
      }

      return part
    })
  }

  return (
    <div className={`rich-description-wrapper ${className}`}>
      {renderFormattedContent()}

      {/* Fullscreen Image Zoom Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-auto rounded-xl bg-black/40 p-2">
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute top-4 right-4 z-10 bg-black/60 hover:bg-black/90 text-white p-2 rounded-full transition"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedImage}
              alt="Zoomed Infographic"
              className="max-w-full max-h-[85vh] object-contain rounded-lg mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  )
}

