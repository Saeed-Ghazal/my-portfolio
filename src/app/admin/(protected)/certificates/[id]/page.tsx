import {
  CertificateForm,
  type CertificateValues,
} from "@/components/admin/certificate-form";
import { DeleteItem } from "@/components/admin/delete-item";
import { EditorPage } from "@/components/admin/editor-page";
import { readItem } from "@/lib/admin-data";

export const instant = false;

export default async function CertificatePage({
  params,
}: PageProps<"/admin/certificates/[id]">) {
  const certificate = await readItem<CertificateValues>(
    "certificates",
    "id,title,issuer,description,issued_at,expiry_date,credential_url,file_path,is_published",
    (await params).id,
  );

  return (
    <EditorPage
      title={certificate?.title ?? "New certificate"}
      back={{ href: "/admin/certificates", label: "All certificates" }}
    >
      <CertificateForm certificate={certificate} />
      {certificate && (
        <DeleteItem
          collection="certificates"
          id={certificate.id}
          name={certificate.title}
        />
      )}
    </EditorPage>
  );
}
