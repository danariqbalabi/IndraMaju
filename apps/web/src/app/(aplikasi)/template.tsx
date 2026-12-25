// Dipasang ulang tiap pindah halaman: isi baru memudar masuk, header dan dock tetap diam.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="ganti-halaman">{children}</div>;
}
