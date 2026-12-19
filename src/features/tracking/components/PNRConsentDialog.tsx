import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Modal } from "@/components/shared/Modal";

interface PNRConsentDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PNRConsentDialog({
  open,
  onConfirm,
  onCancel,
}: PNRConsentDialogProps) {
  return (
    <Modal
      open={open}
      title="Third-party PNR disclosure"
      description="Please review and confirm before looking up your PNR."
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" onClick={onConfirm}>
            I Consent &amp; Fetch Journey
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 rounded-lg border border-risk-moderate/35 bg-risk-moderate/10 p-3.5 text-xs leading-5 text-amber-900">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            This lookup sends your PNR directly from your browser to the
            third-party Loko API (<code>lokox.devh.in</code>), which is not an
            official Indian Railways service.
          </p>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-amber-800">
          <li>
            Loko&apos;s documentation states that a PNR lookup adds the PNR to
            its background tracking system.
          </li>
          <li>
            Fog Mode never stores your raw PNR, passenger names, age, gender, or
            berth details.
          </li>
          <li>
            Raw PNR values are never logged or placed in URLs. Only a masked
            label is saved locally with the journey.
          </li>
        </ul>
      </div>
    </Modal>
  );
}
