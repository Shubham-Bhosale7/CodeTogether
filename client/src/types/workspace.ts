export type WorkspaceNode = {
    id: string;
    parentId : string | null,
    name: string;
    type: "file" | "folder";
    children: string;
}
