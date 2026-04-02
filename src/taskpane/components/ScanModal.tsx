interface ScanModalProps {
  onScan: () => void;
  onDismiss: () => void;
}

export default function ScanModal({ onScan, onDismiss }: ScanModalProps) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-5 mx-4 max-w-xs w-full">
        <h2 className="font-semibold text-gray-900 mb-2">Scan document?</h2>
        <p className="text-gray-600 text-sm mb-4">
          Resume Guard will check this document for consistency issues.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onDismiss}
            className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800"
          >
            Not now
          </button>
          <button
            onClick={onScan}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Scan now
          </button>
        </div>
      </div>
    </div>
  );
}
