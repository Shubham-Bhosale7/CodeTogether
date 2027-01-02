import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  getSortedChildren,
  useWorkspaceStore,
} from "../../store/workspaceStore";
import TreeItem from "./TreeItem";
import InlineNameInput from "./InlineNameInput";
import type { CancelReason, EditAction, EditingProps } from "./editTypes";
import "./Explorer.css";

function Explorer() {
  const nodes = useWorkspaceStore((state) => state.nodes);
  const createNode = useWorkspaceStore((state) => state.createNode);
  const renameNode = useWorkspaceStore((state) => state.renameNode);
  const deleteNode = useWorkspaceStore((state) => state.deleteNode);
  const setActiveFile = useWorkspaceStore((state) => state.setActiveFile);

  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => new Set(["1"]),
  );
  const [selectedIdState, setSelectedIdState] = useState<string | null>(null);
  const selectedId =
    selectedIdState !== null && nodes[selectedIdState] ? selectedIdState : null;

  const [editAction, setEditAction] = useState<EditAction>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const explorerRef = useRef<HTMLDivElement>(null);
  const refocusAfterEdit = useRef(false);

  // After an edit ends with Enter or Escape, give focus back to the explorer
  // so F2 and Delete keep working. This runs after the input has unmounted.
  useEffect(() => {
    if (editAction === null && refocusAfterEdit.current) {
      refocusAfterEdit.current = false;
      explorerRef.current?.focus();
    }
  }, [editAction]);

  const toggleFolder = (folderId: string) => {
    setExpandedFolderIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(folderId)) {
        updated.delete(folderId);
      } else {
        updated.add(folderId);
      }
      return updated;
    });
  };

  const expandFolder = (folderId: string) => {
    setExpandedFolderIds((prev) => {
      if (prev.has(folderId)) return prev;
      return new Set(prev).add(folderId);
    });
  };

  const rootChildren = useMemo(() => getSortedChildren(null, nodes), [nodes]);

  const closeEdit = (refocus = false) => {
    refocusAfterEdit.current = refocus;
    setEditAction(null);
    setEditError(null);
  };

  // Selected folder: create inside it. Selected file: create next to it.
  // Nothing selected (or a stale selection): create at the root.
  const getTargetParentId = (): string | null => {
    if (selectedId === null) return null;
    const selected = nodes[selectedId];
    if (!selected) return null;
    return selected.type === "folder" ? selected.id : selected.parentId;
  };

  const startCreate = (
    parentId: string | null,
    nodeType: "file" | "folder",
  ) => {
    if (parentId !== null) {
      expandFolder(parentId);
    }
    setEditError(null);
    setEditAction({ type: "create", parentId, nodeType });
  };

  const startRename = (nodeId: string) => {
    if (!nodes[nodeId]) return;
    setEditError(null);
    setEditAction({ type: "rename", nodeId });
  };

  // Returns true when the edit is finished, false when the input must stay open.
  const handleConfirm = (text: string): boolean => {
    if (editAction === null) return false;

    if (editAction.type === "create") {
      // Empty name: cancel quietly, no error.
      if (!text.trim()) {
        closeEdit(true);
        return true;
      }

      const result = createNode(
        editAction.parentId,
        text,
        editAction.nodeType,
      );

      if (!result.success) {
        setEditError(result.message);
        return false;
      }

      setSelectedIdState(result.id);
      if (editAction.nodeType === "file") {
        setActiveFile(result.id);
      }
      closeEdit(true);
      return true;
    }

    // Rename
    const node = nodes[editAction.nodeId];
    const newName = text.trim();

    // Node vanished, empty text, or same name: just close quietly.
    // (A case-only change like app.tsx -> App.tsx is a different string,
    // so it goes through to the store, which allows it.)
    if (!node || !newName || newName === node.name) {
      closeEdit(true);
      return true;
    }

    const result = renameNode(node.id, newName);

    if (!result.success) {
      setEditError(result.message);
      return false;
    }

    closeEdit(true);
    return true;
  };

  const handleCancel = (reason: CancelReason) => {
    closeEdit(reason === "escape");
  };

  const handleDelete = (id: string) => {
    const node = nodes[id];
    if (!node) return;

    const hasContents =
      node.type === "folder" && getSortedChildren(node.id, nodes).length > 0;

    const message = hasContents
      ? `Delete "${node.name}" and everything inside it?`
      : `Delete "${node.name}"?`;

    if (!window.confirm(message)) return;

    const result = deleteNode(id);
    if (!result.success) {
      window.alert(result.message);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Ignore keys while an input is open or when typing in any input.
    if (editAction !== null) return;
    if (e.target instanceof HTMLInputElement) return;
    if (selectedId === null) return;

    if (e.key === "F2") {
      e.preventDefault();
      startRename(selectedId);
    } else if (e.key === "Delete") {
      e.preventDefault();
      handleDelete(selectedId);
    }
  };

  const editing: EditingProps = {
    action: editAction,
    error: editError,
    onConfirm: handleConfirm,
    onCancel: handleCancel,
    onChange: () => setEditError(null),
  };

  return (
    <div
      className="explorer"
      ref={explorerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className="explorer__header">
        <h2 className="explorer__title">EXPLORER</h2>
        <div className="explorer__actions">
          <button
            type="button"
            className="explorer__action"
            aria-label="New file"
            title="New file"
            onClick={() => startCreate(getTargetParentId(), "file")}
          >
            📄+
          </button>
          <button
            type="button"
            className="explorer__action"
            aria-label="New folder"
            title="New folder"
            onClick={() => startCreate(getTargetParentId(), "folder")}
          >
            📁+
          </button>
        </div>
      </div>

      {editAction?.type === "create" && editAction.parentId === null && (
        <InlineNameInput
          key={`create-${editAction.nodeType}`}
          depth={0}
          initialValue=""
          error={editError}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          onChange={() => setEditError(null)}
        />
      )}

      {rootChildren.map((node) => (
        <TreeItem
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          onSelect={setSelectedIdState}
          expandedFolderIds={expandedFolderIds}
          onToggle={toggleFolder}
          editing={editing}
        />
      ))}
    </div>
  );
}

export default Explorer;