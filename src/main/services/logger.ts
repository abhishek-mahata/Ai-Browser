import { BrowserWindow } from 'electron'

function send(level: 'info' | 'warn' | 'error', tag: string, message: string): void {
  console.log(`[${tag}] ${message}`)
  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.send('log', { level, tag, message })
  })
}

export const log = {
  info: (tag: string, message: string) => send('info', tag, message),
  warn: (tag: string, message: string) => send('warn', tag, message),
  error: (tag: string, message: string) => send('error', tag, message)
}
