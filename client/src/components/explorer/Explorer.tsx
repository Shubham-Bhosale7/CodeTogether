import { useMemo, useState } from "react";
import {
  getSortedChildren,
  useWorkspaceStore,
} from "../../store/workspaceStore";
import TreeItem from "./TreeItem";
import InlineNameInput from "./InlineNameInput";
import type { EditAction, EditingProps } from "./editTypes";
import "./Explorer.css";

function Explorer() {
  const nodes = useWorkspaceStore((state) => state.nodes);
  const createNode = useWorkspaceStore((state) => state.createNode);
  const setActiveFile = useWorkspaceStore((state) => state.setActiveFile);

  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => new Set(["1"]),
  );
  const [selectedIdState, setSelectedIdState] = useState<string | null>(null);
  const selectedId =
    selectedIdState !== null && nodes[selectedIdState] ? selectedIdState : null;

  const [editAction, setEditAction] = useState<EditAction>(null);
  const [editError, setEditError] = useState<string | null>(null);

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

  const closeEdit = () => {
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

  // Returns true when the edit is finished, false when the input must stay open.
  const handleConfirm = (text: string): boolean => {
    if (editAction === null) return false;

    if (editAction.type === "create") {
      // Empty name: cancel quietly, no error.
      if (!text.trim()) {
        closeEdit();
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
      closeEdit();
      return true;
    }

    // Rename comes next.
    return false;
  };

  const editing: EditingProps = {
    action: editAction,
    error: editError,
    onConfirm: handleConfirm,
    onCancel: closeEdit,
    onChange: () => setEditError(null),
  };

  return (
    <div className="explorer">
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
          onCancel={closeEdit}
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