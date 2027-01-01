import { ListPage } from "@/components/admin/list-page";
import { readList } from "@/lib/admin-data";
import { fileUrl } from "@/lib/files";

export const instant = false;

type Row = {
  id: string;
  title: string;
  issuer: string;
  file_path: string | null;
  is_published: boolean;
};

export default async function CertificatesPage() {
  const certificates = await readList<Row>(
    "certificates",
    "id,title,issuer,file_path,is_published",
  );

  return (
    <ListPage
      title="Certificates"
      hint="Drag a certificate by its handle, or use the arrows, to change the order."
      add="Add a certificate"
      collection="certificates"
      page="/admin/certificates"
      items={certificates.map((certificate) => ({
        id: certificate.id,
        title: certificate.title,
        detail: certificate.issuer,
        image: certificate.file_path
          ? fileUrl(certificate.file_path)
          : undefined,
        visible: certificate.is_published,
      }))}
    />
  );
}
