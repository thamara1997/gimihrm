'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, X } from 'lucide-react';
import { approveLeave, rejectLeave } from '@/actions/leave-approval';
// Removed toast

export default function LeaveActionButtons({ requestId }: { requestId: string }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: 'approve' | 'reject') => {
    setIsLoading(true);
    try {
      let res;
      if (action === 'approve') {
        res = await approveLeave(requestId, '');
      } else {
        res = await rejectLeave(requestId, '');
      }
      
      if (res?.error) {
        alert(res.error);
      } else {
        alert(`Request ${action}d successfully.`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button 
        size="sm" 
        variant="outline" 
        className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
        onClick={() => handleAction('approve')}
        disabled={isLoading}
        title="Approve"
      >
        <Check className="h-4 w-4" />
      </Button>
      <Button 
        size="sm" 
        variant="outline" 
        className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
        onClick={() => handleAction('reject')}
        disabled={isLoading}
        title="Reject"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
