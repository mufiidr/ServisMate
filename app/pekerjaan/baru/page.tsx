import { FormPekerjaanBaru } from "@/components/form-pekerjaan-baru";
import { Judul } from "@/components/umum";

export default function PekerjaanBaru() {
  return (
    <>
      <Judul sub="Catat perangkat pelanggan yang masuk">Pekerjaan Baru</Judul>
      <FormPekerjaanBaru />
    </>
  );
}
