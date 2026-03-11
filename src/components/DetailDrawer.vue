<script setup lang="ts">
import { ref, watch, onUnmounted, nextTick } from "vue";
import type { Task } from "@/types";
import * as Y from "yjs";

import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { GFM } from "@lezer/markdown";

import {
  prosemarkBasicSetup,
  prosemarkBaseThemeSetup,
  prosemarkMarkdownSyntaxExtensions,
} from "@prosemark/core";
import { htmlBlockExtension } from "@prosemark/render-html";
import { pasteRichTextExtension } from "@prosemark/paste-rich-text";
import { spellcheckExtension } from "@prosemark/spellcheck-frontend";

import { yCollab } from "y-codemirror.next";

const props = defineProps<{
  task: Task | null;
  getYDoc: () => Y.Doc | null;
  getProvider: () => any | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const drawerBodyEl = ref<HTMLElement | null>(null);
let editorView: EditorView | null = null;

function setupEditor(taskId: string) {
  destroyEditor();

  const ydoc = props.getYDoc();
  const provider = props.getProvider();
  if (!ydoc || !drawerBodyEl.value) return;

  const yText = ydoc.getText(`task-detail-${taskId}`);

  const extensions = [
    // Adds support for the Markdown language
    markdown({
      // adds support for standard syntax highlighting inside code fences
      codeLanguages: languages,
      extensions: [
        // GitHub Flavored Markdown (support for autolinks, strikethroughs)
        GFM,
        // additional parsing tags for existing markdown features, backslash escapes, emojis
        prosemarkMarkdownSyntaxExtensions,
      ],
    }),

    prosemarkBasicSetup(),

    prosemarkBaseThemeSetup(),

    htmlBlockExtension,
    pasteRichTextExtension(),
    spellcheckExtension,
    yCollab(yText, provider?.awareness ?? undefined),
    EditorView.theme({
      "&": {
        height: "100%",
        fontSize: "14px",
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
      },
      ".cm-scroller": {
        overflow: "auto",
      },
      "&.cm-focused": {
        outline: "none",
      },
      ".cm-content": {
        minHeight: "100%",
        padding: "0",
        fontFamily: "inherit",
        lineHeight: "1.6",
        caretColor: "var(--cursor-color)",
      },
      ".cm-cursor": {
        borderLeftColor: "var(--cursor-color)",
      },
      ".cm-activeLine": {
        backgroundColor: "var(--bg-hover)",
      },
      ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
        backgroundColor: "var(--accent-bg)",
      },
    }),
  ];

  const state = EditorState.create({
    doc: yText.toString(),
    extensions,
  });

  editorView = new EditorView({
    state,
    parent: drawerBodyEl.value,
  });
}

function destroyEditor() {
  editorView?.destroy();
  editorView = null;
}

function focusEditor() {
  editorView?.focus();
}

watch(
  () => props.task?.id,
  async (taskId) => {
    if (taskId) {
      await nextTick();
      setupEditor(taskId);
    } else {
      destroyEditor();
    }
  },
);

onUnmounted(destroyEditor);
</script>

<template>
  <Transition name="drawer">
    <div v-if="task" class="detail-drawer">
      <div class="drawer-header">
        <h3 class="drawer-title">{{ task.text }}</h3>
        <button class="drawer-close" @click="emit('close')">&times;</button>
      </div>
      <div class="drawer-body">
        <div ref="drawerBodyEl" class="drawer-editor-card" @click="focusEditor">
          <div v-if="!editorView" class="drawer-placeholder">
            Click to start writing notes, acceptance criteria, testing instructions...
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.detail-drawer {
  position: fixed;
  top: 0;
  right: 0;
  width: 400px;
  height: 100vh;
  background: var(--bg-primary);
  border-left: 1px solid var(--border);
  box-shadow: -4px 0 12px var(--shadow-drawer);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  color: var(--text-primary);
}
.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-secondary);
  flex-shrink: 0;
}
.drawer-title {
  font-size: 16px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin: 0;
  flex: 1;
  min-width: 0;
}
.drawer-close {
  border: none;
  background: none;
  font-size: 20px;
  cursor: pointer;
  color: var(--text-muted);
  padding: 0 4px;
  line-height: 1;
  flex-shrink: 0;
  margin-left: 8px;
}
.drawer-close:hover {
  color: var(--text-primary);
}
.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}
.drawer-editor-card {
  background: var(--bg-page);
  border: 1px solid var(--border-light);
  border-radius: 8px;
  padding: 16px;
  min-height: 200px;
  cursor: text;
}
.drawer-editor-card:focus-within {
  border-color: var(--border-focus);
  box-shadow: 0 0 0 2px var(--accent-bg);
}
.drawer-editor-card :deep(.cm-editor) {
  height: 100%;
  background: transparent !important;
}
.drawer-editor-card :deep(.yRemoteSelection) {
  background-color: rgba(74, 144, 217, 0.3);
}
.drawer-editor-card :deep(.yRemoteSelectionHead) {
  position: absolute;
  border-left: 2px solid #4a90d9;
  height: 1.2em;
}
.drawer-placeholder {
  color: var(--text-placeholder);
  font-size: 13px;
  font-style: italic;
  line-height: 1.6;
  padding: 4px 0;
}
/* Drawer transition */
.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.2s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(100%);
}
</style>
