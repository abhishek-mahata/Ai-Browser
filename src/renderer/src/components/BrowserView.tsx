import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCw, X, ExternalLink, Shield } from 'lucide-react'

interface BrowserViewProps {
  url: string
  onClose: () => void
}

export default function BrowserView({ url, onClose }: BrowserViewProps) {
  const webviewRef = useRef<HTMLWebViewElement>(null)
  const [currentUrl, setCurrentUrl] = useState(url)
  const [title, setTitle] = useState('Loading...')
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const webview = webviewRef.current
    if (!webview) return

    let ready = false

    const updateNavState = () => {
      if (!ready) return
      try {
        setCurrentUrl((webview as any).getURL())
        setTitle((webview as any).getTitle())
        setCanGoBack((webview as any).canGoBack())
        setCanGoForward((webview as any).canGoForward())
      } catch {
        // webview not ready yet
      }
    }

    const onDomReady = () => {
      ready = true
      setIsLoading(false)
      updateNavState()
    }

    const onStartLoading = () => setIsLoading(true)
    const onStopLoading = () => {
      setIsLoading(false)
      updateNavState()
    }

    // Handle links that try to open new windows — navigate in-place instead
    const onNewWindow = (e: any) => {
      e.preventDefault()
      if (e.url && ready) {
        ;(webview as any).loadURL(e.url)
      }
    }

    webview.addEventListener('dom-ready', onDomReady)
    webview.addEventListener('did-navigate', updateNavState)
    webview.addEventListener('did-navigate-in-page', updateNavState)
    webview.addEventListener('did-start-loading', onStartLoading)
    webview.addEventListener('did-stop-loading', onStopLoading)
    webview.addEventListener('page-title-updated', updateNavState)
    webview.addEventListener('new-window', onNewWindow)

    return () => {
      webview.removeEventListener('dom-ready', onDomReady)
      webview.removeEventListener('did-navigate', updateNavState)
      webview.removeEventListener('did-navigate-in-page', updateNavState)
      webview.removeEventListener('did-start-loading', onStartLoading)
      webview.removeEventListener('did-stop-loading', onStopLoading)
      webview.removeEventListener('page-title-updated', updateNavState)
      webview.removeEventListener('new-window', onNewWindow)
    }
  }, [])

  const goBack = () => (webviewRef.current as any)?.goBack()
  const goForward = () => (webviewRef.current as any)?.goForward()
  const reload = () => (webviewRef.current as any)?.reload()

  const openExternal = () => {
    window.open(currentUrl, '_blank')
  }

  let hostname = ''
  try {
    hostname = new URL(currentUrl).hostname
  } catch {
    hostname = currentUrl
  }

  return (
    <div className="flex h-full flex-col bg-zinc-950">
      {/* Browser toolbar */}
      <div className="flex items-center gap-1 border-b border-zinc-800 bg-zinc-900 px-2 py-1.5">
        {/* Navigation buttons */}
        <button
          onClick={onClose}
          title="Back to results"
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X size={16} />
        </button>
        <button
          onClick={goBack}
          disabled={!canGoBack}
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30"
        >
          <ArrowLeft size={16} />
        </button>
        <button
          onClick={goForward}
          disabled={!canGoForward}
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-30"
        >
          <ArrowRight size={16} />
        </button>
        <button
          onClick={reload}
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          <RotateCw size={14} className={isLoading ? 'animate-spin' : ''} />
        </button>

        {/* URL bar */}
        <div className="mx-2 flex flex-1 items-center gap-2 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5">
          <Shield size={12} className="shrink-0 text-zinc-500" />
          <span className="truncate text-xs text-zinc-400">{hostname}</span>
          <span className="truncate text-xs text-zinc-600">{currentUrl}</span>
        </div>

        {/* Open in external browser */}
        <button
          onClick={openExternal}
          title="Open in default browser"
          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          <ExternalLink size={14} />
        </button>
      </div>

      {/* Page title */}
      <div className="border-b border-zinc-800/50 bg-zinc-900/50 px-4 py-1">
        <p className="truncate text-xs text-zinc-500">{title}</p>
      </div>

      {/* Webview */}
      <webview
        ref={webviewRef as any}
        src={url}
        className="flex-1"
        style={{ display: 'flex', flex: 1 }}
      />
    </div>
  )
}
