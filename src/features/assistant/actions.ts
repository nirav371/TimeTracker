"use server"

// Server actions for the assistant page. These are not commands on purpose:
// the assistant runs commands, so it must not be able to call itself.

import { runAction } from "@/lib/action"
import { ask, decide, undo, type ChatState } from "./engine"

export async function askAssistant(conversationId: string | null, text: string, spoken = false) {
  return runAction<ChatState>(() => ask(conversationId, text, spoken))
}

export async function decideAction(actionId: string, approve: boolean) {
  return runAction<ChatState>(() => decide(actionId, approve))
}

export async function undoAction(actionId: string) {
  return runAction<ChatState>(() => undo(actionId))
}
