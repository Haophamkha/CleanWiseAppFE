import { View } from "react-native";
import type { ComplaintAttachment } from "../types/Complaint";
import { EvidenceGallery } from "./EvidenceGallery";

export function EvidenceAttachments({ attachments }: { attachments: ComplaintAttachment[] }) {
  if (!attachments.length) return null;
  return <View className="mt-3">
    <EvidenceGallery files={attachments.map(file => ({ uri: file.file, type: file.file_type }))} />
  </View>;
}
