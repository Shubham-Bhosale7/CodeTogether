import { useMemo } from "react";
import {
  getSortedChildren,
  useWorkspaceStore,
} from "../../store/workspaceStore";
import type { WorkspaceNode } from "../../types/workspace";
import InlineNameInput from "./InlineNameInput";
import type { EditingProps } from "./editTypes";

interface TreeItemProps {
  node: WorkspaceNode;
  depth: number;
  selectedId: string | null;
  onSelect: (nodeId: string) => void;
  expandedFolderIds: Set<string>;
  onToggle: (folderId: string) => void;
  editing: EditingProps;
}

function TreeItem({
  node,
  depth,
  selectedId,
  onSelect,
  expandedFolderIds,
  onToggle,
  editing,
}: TreeItemProps) {
  const isExpanded = expandedFolderIds.has(node.id);
  const nodes = useWorkspaceStore((state) => state.nodes);
  const activeFileId = useWorkspaceStore((state) => state.activeFileId);
  const setActiveFile = useWorkspaceStore((state) => state.setActiveFile);

  const children = useMemo(
    () =>
      node.type === "folder" && isExpanded
        ? getSortedChildren(node.id, nodes)
        : [],
    [isExpanded, node.id, node.type, nodes],
  );

  const isActive = node.type === "file" && activeFileId === node.id;
  const isSelected = selectedId === node.id;
  const isRenaming =
    editing.action?.type === "rename" && editing.action.nodeId === node.id;

  return (
    <div className="tree-node">
      <div
        onClick={() => {
          onSelect(node.id);
          if (node.type === "folder") {
            onToggle(node.id);
          } else {
            setActiveFile(node.id);
          }
        }}
        aria-expanded={node.type === "folder" ? isExpanded : undefined}
        style={{ paddingLeft: `${16 + depth * 16}px` }}
        className={`tree-item ${isActive ? "tree-item--active" : "tree-item--inactive"}${isSelected ? " tree-item--selected" : ""}`}
      >
        <span className="tree-item__icon" aria-hidden="true">
          {node.type === "folder" ? (isExpanded ? "📂" : "📁") : "📄"}
        </span>
        {isRenaming ? (
          <InlineNameInput
            key={`rename-${node.id}`}
            inline
            initialValue={node.name}
            error={editing.error}
            onConfirm={editing.onConfirm}
            onCancel={editing.onCancel}
            onChange={editing.onChange}
          />
        ) : (
          <span className="tree-item__name">{node.name}</span>
        )}
      </div>

      {node.type === "folder" && isExpanded && (
        <div className="tree-children">
          {editing.action?.type === "create" &&
            editing.action.parentId === node.id && (
              <InlineNameInput
                key={`create-${editing.action.nodeType}`}
                depth={depth + 1}
                initialValue=""
                error={editing.error}
                onConfirm={editing.onConfirm}
                onCancel={editing.onCancel}
                onChange={editing.onChange}
              />
            )}
          {children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              expandedFolderIds={expandedFolderIds}
              onToggle={onToggle}
              editing={editing}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default TreeItem;