'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Badge, Card } from '@zoneforge/ui';
import { useAuth } from '@/lib/auth';

export default function DnsRecordsPage() {
  const params = useParams<{ id: string }>();
  const { headers } = useAuth();
  const [records, setRecords] = useState<
    Array<{ id: string; type: string; name: string; value: string; ttl: number }>
  >([]);

  useEffect(() => {
    if (!params.id) return;
    void fetch(`/api/domains/${params.id}/records`, { headers })
      .then((r) => r.json())
      .then(setRecords)
      .catch(() => setRecords([]));
  }, [params.id, headers]);

  return (
    <>
      <section className="zf-hero">
        <h1>Records DNS</h1>
        <p>Liste synchronisée depuis OVH.</p>
      </section>
      <div className="zf-grid">
        {records.map((r) => (
          <Card key={r.id} title={`${r.type} ${r.name}`}>
            <p style={{ margin: '0 0 0.5rem', wordBreak: 'break-all' }}>{r.value}</p>
            <Badge tone="neutral">TTL {r.ttl}</Badge>
          </Card>
        ))}
      </div>
    </>
  );
}
