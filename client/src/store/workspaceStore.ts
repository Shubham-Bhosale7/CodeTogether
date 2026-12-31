import type { WorkspaceNode } from "../types/workspace";
import { create } from "zustand";

type WorkspaceStore = {
  nodes: Record<string, WorkspaceNode>;

  createNode: (
    parentId: string | null,
    name: string,
    type: "file" | "folder",
  ) => CreateNodeResult;

  renameNode: (id: string, newName: string) => ActionResult;

  deleteNode: (id: string) => ActionResult;

  getChildren: (parentId: string | null) => WorkspaceNode[];

  getNodePath: (id: string) => string | null;

  activeFileId: string | null;

  setActiveFile: (id: string | null) => void;
};


export type ActionResult =
  | { success: true }
  | { success: false; message: string };

export type CreateNodeResult =
  | { success: true; id: string }
  | { success: false; message: string };

const initialNodes: Record<string, WorkspaceNode> = {
  "1": {
    id: "1",
    parentId: null,
    name: "src",
    type: "folder",
  },
  "2": {
    id: "2",
    parentId: "1",
    name: "App.tsx",
    type: "file",
  },
  "3": {
    id: "3",
    parentId: "1",
    name: "index.css",
    type: "file",
  },
  "4": {
    id: "4",
    parentId: null,
    name: "public",
    type: "folder",
  },
  "5": {
    id: "5",
    parentId: null,
    name: "package.json",
    type: "file",
  },
  "6": {
    id: "6",
    parentId: "1",
    name: "components",
    type: "folder",
  },
  "7": {
    id: "7",
    parentId: "6",
    name: "Button.tsx",
    type: "file",
  },
  "8": {
    id: "8",
    parentId: "1",
    name: "hooks",
    type: "folder",
  },
  "9": {
    id: "9",
    parentId: "8",
    name: "useSum.ts",
    type: "file",
  },
};

function isValidName(
  name: string,
  parentId: string | null,
  nodes: Record<string, WorkspaceNode>,
  excludedId?: string,
): string | null {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return "Name cannot be empty";
  }
  if (trimmedName.includes("/")) {
    return "Name cannot contain /";
  }

  const duplicate = Object.values(nodes).some(
    (node) =>
      node.id !== excludedId &&
      node.parentId === parentId &&
      node.name.toLowerCase() === trimmedName.toLowerCase(),
  );
  return duplicate
    ? "A node with this name already exists in this folder"
    : null;
}

function collectDescendants(
  parentId: string,
  nodes: Record<string, WorkspaceNode>,
): string[] {
  const children = Object.values(nodes).filter(
    (node) => node.parentId === parentId,
  );

  return children.flatMap((child) => [
    child.id,
    ...(child.type === "folder" ? collectDescendants(child.id, nodes) : []),
  ]);
}

export function getSortedChildren(
  parentId: string | null,
  nodes: Record<string, WorkspaceNode>,
): WorkspaceNode[] {
  return Object.values(nodes)
    .filter((node) => node.parentId === parentId)
    .sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === "folder" ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
}

export const useWorkspaceStore = create<WorkspaceStore>()((set, get) => ({
  nodes: initialNodes,

  // Create a file or folder
  createNode: (parentId, name, type) => {
    const { nodes } = get();

    if (parentId !== null) {
      const parent = nodes[parentId];
      if (!parent) {
        return { success: false, message: "Parent folder not found" };
      }
      if (parent.type !== "folder") {
        return { success: false, message: "Parent is not a folder" };
      }
    }

    const nameError = isValidName(name, parentId, nodes);
    if (nameError) {
      return { success: false, message: nameError };
    }

    const id = crypto.randomUUID();
    set({
      nodes: {
        ...nodes,
        [id]: {
          id,
          parentId,
          name: name.trim(),
          type,
        },
      },
    });

    return { success: true, id };
  },

  // Rename a file or folder
  renameNode: (id, newName) => {
    const { nodes } = get();
    const node = nodes[id];

    if (!node) {
      return { success: false, message: "Node not found" };
    }

    const nameError = isValidName(newName, node.parentId, nodes, id);
    if (nameError) {
      return { success: false, message: nameError };
    }

    set({
      nodes: {
        ...nodes,
        [id]: {
          ...node,
          name: newName.trim(),
        },
      },
    });

    return { success: true };
  },

  // Delete a file or folder and its descendants
  deleteNode: (id) => {
    const { nodes, activeFileId } = get();
    const node = nodes[id];

    if (!node) {
      return { success: false, message: "Node not found" };
    }

    const idsToDelete = [
      id,
      ...(node.type === "folder" ? collectDescendants(id, nodes) : []),
    ];

    const updatedNodes = { ...nodes };

    idsToDelete.forEach((nodeId) => {
      delete updatedNodes[nodeId];
    });

    set({
      nodes: updatedNodes,
      activeFileId: idsToDelete.includes(activeFileId ?? "")
        ? null
        : activeFileId,
    });

    return { success: true };
  },

  getChildren: (parentId) => {
    return getSortedChildren(parentId, get().nodes);
  },

  getNodePath: (id) => {
    const nodes = get().nodes;
    const path: string[] = [];

    let currentNode = nodes[id];

    if (!currentNode) return null;

    while (currentNode) {
      path.push(currentNode.name);
      if (currentNode.parentId === null) {
        break;
      }

      currentNode = nodes[currentNode.parentId];

      if (!currentNode) return null;
    }

    return path.reverse().join("/");
  },

  activeFileId: null,

  setActiveFile: (id) => {
    if (id === null) {
      set({ activeFileId: null });
      return;
    }

    if (get().nodes[id]?.type !== "file") {
      return;
    }

    set({ activeFileId: id });
  },
}));
