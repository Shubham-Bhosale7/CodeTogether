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

// Why an edit was cancelled. Only "escape" returns focus to the explorer,
// so clicking elsewhere never steals focus.
export type CancelReason = "escape" | "blur";

// Everything a TreeItem needs to show the input, bundled in one object.
export interface EditingProps {
  action: EditAction;
  error: string | null;
  onConfirm: (text: string) => boolean;
  onCancel: (reason: CancelReason) => void;
  onChange: () => void;
}