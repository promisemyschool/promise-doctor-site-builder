'use client';
import { useEffect, useState } from 'react';
import { Desk } from '../../components/desk';
import { token } from '../../lib/api';

export default function Appointments() {
  const [ready, setReady] = useState(false);
  useEffect(() => { if (token()) setReady(true); else location.replace('/'); }, []);
  return ready ? <Desk /> : null;
}
