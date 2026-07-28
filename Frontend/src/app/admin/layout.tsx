/** Force LTR for all `/admin/*` routes. */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      dir="ltr"
      lang="en"
      className="admin-branch-ltr min-h-0 [text-align:start]"
    >
      {children}
    </div>
  );
}
