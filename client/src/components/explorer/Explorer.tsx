import { useMemo, useState } from "react";
import { useWorkspaceStore } from "../../store/workspaceStore";
import { getSortedChildren } from "../../store/workspaceStore";
import TreeItem from "./TreeItem";
import "./Explorer.css";

function Explorer() {
  const nodes = useWorkspaceStore((state) => state.nodes);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => new Set(["1"]),
  );
  const [selectedIdState, setSelectedIdState] = useState<string | null>(null);
  const selectedId =
    selectedIdState !== null && nodes[selectedIdState] ? selectedIdState : null;

  const toggleFolder = (folderId: string) => {
    if (!expandedFolderIds.has(folderId)) {
      expandFolder(folderId);
      return;
    }

    setExpandedFolderIds((prev) => {
      const updated = new Set(prev);
      updated.delete(folderId);
      return updated;
    });
  };
  const expandFolder = (folderId: string) => {
    setExpandedFolderIds((prev) => {
      if (prev.has(folderId)) {
        return prev;
      }

      return new Set(prev).add(folderId);
    });
  };
  const rootChildren = useMemo(() => getSortedChildren(null, nodes), [nodes]);
  return (
    <div className="explorer">
      <h2 className="explorer__title">EXPLORER</h2>
      {rootChildren.map((node) => (
        <TreeItem
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedId}
          onSelect={setSelectedIdState}
          expandedFolderIds={expandedFolderIds}
          onToggle={toggleFolder}
        />
      ))}
    </div>
  );
}

export default Explorer;
