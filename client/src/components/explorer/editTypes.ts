export type CreateAction = {
  type: "create";
  parentId: string | null;
  nodeType: "file" | "folder";
};

export type RenameAction = {
  type: "rename";
  nodeId: string;
};

export type EditAction = CreateAction | RenameAction | null;

// Everything a TreeItem needs to show the input, bundled in one object.
export interface EditingProps {
  action: EditAction;
  error: string | null;
  onConfirm: (text: string) => boolean;
  onCancel: () => void;
  onChange: () => void;
}