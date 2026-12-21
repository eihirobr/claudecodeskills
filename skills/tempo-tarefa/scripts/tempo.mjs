#!/usr/bin/env node
// Cronômetro com estimativa de término (conversão da mod tempo-tarefa).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_MS = 60_000
const MAX_HISTORY = 20
const dir = join(homedir(), '.claude', 'tempo-tarefa')
const file = join(dir, 'state.json')

const EMPTY = { run: { startedAt: null, endedAt: null, done: 0, total: 0 }, history: [] }

function load() {
  try {
    const s = JSON.parse(readFileSync(file, 'utf8'))
    return { run: { ...EMPTY.run, ...s.run }, history: Array.isArray(s.history) ? s.history.filter(n => typeof n === 'number') : [] }
  } catch {
    return structuredClone(EMPTY)
  }
}

function save(state) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, JSON.stringify(state, null, 2))
}

export function fmt(ms) {
  const s = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}h${String(m % 60).padStart(2, '0')}m` : `${m}:${ss}`
}

export function median(list) {
  if (list.length < 3) return null
  const sorted = [...list].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? null
}

export function estimate(r, at, past) {
  if (r.startedAt === null) return null
  const elapsed = (r.endedAt ?? at) - r.startedAt
  let total
  let source
  if (r.total > 0 && r.done > 0) {
    total = (elapsed / r.done) * r.total
    source = 'checklist'
  } else {
    const m = median(past)
    total = m ?? DEFAULT_MS
    source = m === null ? 'padrão' : 'histórico'
  }
  const isOver = elapsed > total
  if (isOver) total = elapsed * 1.25
  if (r.endedAt !== null) total = elapsed
  return { elapsed, total, remaining: Math.max(0, total - elapsed), source, isOver }
}

function bar(value, max, width = 20) {
  const ratio = max > 0 ? Math.min(1, value / max) : 0
  const filled = Math.round(ratio * width)
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${Math.round(ratio * 100)}%`
}

function status(state) {
  const { run, history } = state
  const est = estimate(run, Date.now(), history)
  if (!est) return `Nenhuma tarefa em andamento. Histórico: ${history.length} tarefas registradas.`
  const isRunning = run.endedAt === null
  const lines = [isRunning ? 'Tarefa em andamento' : 'Tarefa concluída']
  lines.push(bar(isRunning ? est.elapsed : 1, isRunning ? est.total : 1))
  lines.push(`Decorrido: ${fmt(est.elapsed)}`)
  if (isRunning) {
    const end = new Date(Date.now() + est.remaining)
    const hhmm = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
    lines.push(`Faltam: ~${fmt(est.remaining)} (previsão ${hhmm})${est.isOver ? ' (passou da estimativa)' : ''}`)
    lines.push(`Estimativa por: ${est.source}`)
  }
  if (run.total > 0) lines.push(`Etapas: ${run.done} de ${run.total}`)
  return lines.join('\n')
}

function main() {
  const [cmd = 'status', ...args] = process.argv.slice(2)
  const state = load()

  if (cmd === 'start') {
    state.run = { ...EMPTY.run, startedAt: Date.now() }
    save(state)
    console.log('Tarefa iniciada. Cronômetro rodando.')
  } else if (cmd === 'progress') {
    const done = Number(args[0])
    const total = Number(args[1])
    if (!Number.isInteger(done) || !Number.isInteger(total) || done < 0 || total < done) {
      console.error('Uso: tempo.mjs progress <feitas> <total> (inteiros, feitas <= total)')
      process.exit(1)
    }
    if (state.run.startedAt === null) state.run.startedAt = Date.now()
    state.run.done = done
    state.run.total = total
    save(state)
    console.log(status(state))
  } else if (cmd === 'finish') {
    if (state.run.startedAt === null || state.run.endedAt !== null) {
      console.log('Nenhuma tarefa em andamento para encerrar.')
      return
    }
    state.run.endedAt = Date.now()
    const duration = state.run.endedAt - state.run.startedAt
    if (duration > 0) state.history = [...state.history, duration].slice(-MAX_HISTORY)
    save(state)
    console.log(`Tarefa concluída em ${fmt(duration)}.`)
  } else if (cmd === 'status') {
    console.log(status(state))
  } else {
    console.error('Comandos: start | progress <feitas> <total> | status | finish')
    process.exit(1)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
