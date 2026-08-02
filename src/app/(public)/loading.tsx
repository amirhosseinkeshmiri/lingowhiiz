import { Spinner } from "@/components/ui";
export default function Loading() {
  return (
    <div className="public-loading" role="status">
      <Spinner label="در حال بارگذاری صفحه" />
    </div>
  );
}
