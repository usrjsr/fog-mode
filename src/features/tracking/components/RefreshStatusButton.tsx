import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/shared/Button";

interface RefreshStatusButtonProps {
  loading: boolean;
  onRefresh: () => void;
  disabled?: boolean;
}

export function RefreshStatusButton({
  loading,
  onRefresh,
  disabled,
}: RefreshStatusButtonProps) {
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={loading || disabled}
      onClick={onRefresh}
    >
      {loading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Refreshing...
        </>
      ) : (
        <>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh Status
        </>
      )}
    </Button>
  );
}
