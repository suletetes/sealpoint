import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DynamicTable, Inline, Link, Lozenge,
  SectionMessage, Spinner, Stack, Text, Textfield, useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = 60; // ~5 minutes of graph propagation

function statusAppearance(status) {
  if (status === 'supported' || status === 'sealed') return 'success';
  if (status === 'unsupported' || status === 'error') return 'danger';
  if (status === 'partial' || status === 'refused' || status === 'unavailable') return 'warning';
  return 'neutral';
}

function stateLozenge(rowStatus) {
  if (rowStatus === 'changed') return 'danger';
  if (rowStatus === 'unknown') return 'warning';
  return 'success';
}

function Banner({ result, view }) {
  if (!result) return null;
  if (result.status === 'refused') {
    return (
      <SectionMessage appearance="warning" title="Evidence could not be assembled">
        <Text>{result.reason || 'No seal was created.'}</Text>
        {result.notes?.length ? <Text size="small">{result.notes.join(' · ')}</Text> : null}
      </SectionMessage>
    );
  }
  if (result.status === 'error') {
    return <SectionMessage appearance="error" title="The check could not complete"><Text>{result.reason}</Text></SectionMessage>;
  }
  if (result.status === 'supported') {
    return <SectionMessage appearance="success" title="All sealed evidence is unchanged."><Text>{result.summary}</Text></SectionMessage>;
  }
  if (result.status === 'partial') {
    return (
      <SectionMessage appearance="warning" title="Some objects could not be checked">
        <Text>{result.summary}</Text>
        <Text size="small">Unknown objects are excluded from the changed count. They are never treated as safe.</Text>
      </SectionMessage>
    );
  }
  if (result.status === 'unsupported') {
    return <SectionMessage appearance="error" title="Decision no longer supported"><Text>{result.summary}</Text></SectionMessage>;
  }
  if (view === 'sealed') {
    return <SectionMessage appearance="information" title="Sealed"><Text>Use Check decision to re-read the evidence as the current user.</Text></SectionMessage>;
  }
  return null;
}

function EvidenceTable({ rows, emptyLabel }) {
  const head = {
    cells: [
      { key: 'object', content: 'Object', width: '35%' },
      { key: 'type', content: 'Type', width: '18%' },
      { key: 'state', content: 'State', width: '17%' },
      { key: 'reason', content: 'Reason', width: '30%' },
    ],
  };
  const tableRows = (rows || []).map((row, index) => ({
    key: `${row.ari || 'row'}-${index}`,
    cells: [
      {
        key: `object-${index}`,
        content: row.url
          ? <Link href={row.url} openNewTab>{row.label}</Link>
          : <Text as="span" weight="medium">{row.label}</Text>,
      },
      { key: `type-${index}`, content: <Text as="span" size="small">{row.type || '—'}</Text> },
      {
        key: `state-${index}`,
        content: <Lozenge appearance={stateLozenge(row.status)}>{row.status || 'sealed'}</Lozenge>,
      },
      {
        key: `reason-${index}`,
        content: <Text as="span" size="small">{row.reason || (row.sealedState ? JSON.stringify(row.sealedState) : '—')}</Text>,
      },
    ],
  }));

  return (
    <DynamicTable
      head={head}
      rows={tableRows}
      caption="Sealed evidence objects"
      Label="Evidence objects with sealed and current states"
      emptyView={<Text>{emptyLabel || 'No evidence objects are available.'}</Text>}
    />
  );
}

function ProgressRegion({ busy, step, total }) {
  return (
    <Box role="status">
      <Inline space="space.100" alignBlock="center">
        {busy ? <Spinner size="small" label="Working" /> : null}
        <Text as="span" size="small">
          {busy ? (total ? `Checking ${step} of ${total} objects…` : 'Working…') : '\u00a0'}
        </Text>
      </Inline>
    </Box>
  );
}

const App = () => {
  const context = useProductContext();
  const pageId = context?.extension?.content?.id;
  const [view, setView] = useState('loading');
  const [data, setData] = useState(null);
  const [result, setResult] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [statement, setStatement] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [total, setTotal] = useState(0);
  const [graphReady, setGraphReady] = useState(false);
  const [sealRecord, setSealRecord] = useState(null);
  const [successor, setSuccessor] = useState('');
  const pollRef = useRef(null);

  const invokeApp = useCallback(async (action, extra = {}) => {
    return invoke('sealpoint-resolver', { action, ...extra });
  }, []);

  const refresh = useCallback(async () => {
    if (!pageId) return;
    setBusy(true);
    try {
      const state = await invokeApp('getState', { pageId });
      setData(state);
      setView(state.view || 'empty');
      if (state.view === 'sealed') {
        setEvidence([{
          label: 'Sealed evidence',
          type: 'seal',
          status: 'sealed',
          reason: `${state.evidenceCount} objects sealed at ${state.sealedAt}`,
        }]);
      }
    } catch (error) {
      setResult({ status: 'error', reason: error.message || 'The app could not load.' });
    } finally {
      setBusy(false);
    }
  }, [pageId, invokeApp]);

  useEffect(() => {
    if (pageId) refresh();
  }, [pageId, refresh]);

  useEffect(() => () => {
    if (pollRef.current) clearTimeout(pollRef.current);
  }, []);

  const pollEvidence = useCallback((attempt = 0) => {
    if (attempt >= MAX_POLLS) {
      setResult({
        status: 'refused',
        reason: 'Evidence did not become available. A graph scope may be missing; no seal was created.',
      });
      return;
    }
    pollRef.current = setTimeout(async () => {
      try {
        const assembled = await invokeApp('collectEvidence', { pageId });
        if (assembled.status === 'ready') {
          setEvidence(assembled.evidence);
          setGraphReady(true);
          setView('unsealed');
          setResult(assembled.notes?.length ? { status: 'information', notes: assembled.notes } : null);
          return;
        }
      } catch (error) {
        // keep polling; the last attempt will report refusal
      }
      pollEvidence(attempt + 1);
    }, POLL_INTERVAL_MS);
  }, [pageId, invokeApp]);

  const run = async (action, extra = {}, options = {}) => {
    setBusy(true);
    setStep(0);
    setTotal(options.total || 0);
    try {
      const response = await invokeApp(action, { pageId, ...extra });
      if (response.status === 'sealed' || response.status === 'recorded' || response.status === 'clean') {
        setResult(response.status === 'clean'
          ? { status: 'information', reason: response.message }
          : null);
        await refresh();
        return;
      }
      if (response.status === 'changed') {
        setResult({ status: 'information', reason: response.message });
        return;
      }
      if (Array.isArray(response.rows)) {
        setEvidence(response.rows);
        setTotal(response.rows.length);
        setStep(response.rows.length);
      } else if (response.decisions) {
        setEvidence(response.decisions.flatMap((decision) => decision.items || []));
      }
      setResult(response);
    } catch (error) {
      setResult({ status: 'error', reason: error.message || 'The action failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (!pageId || view === 'loading') {
    return <Spinner label="Loading decision" />;
  }

  const isSample = Boolean(data?.sample);
  const headerStatus = result?.status || (data?.supersededBy ? 'superseded' : view);

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance={statusAppearance(headerStatus)}>{headerStatus}</Lozenge>
      </Inline>

      {(data?.statement || data?.draft?.statement || statement) ? (
        <Box>
          <Text as="span" weight="bold">Decision: </Text>
          <Text as="span">{data?.statement || data?.draft?.statement || statement}</Text>
        </Box>
      ) : null}

      {data?.supersededBy ? (
        <SectionMessage appearance="information" title="Historical">
          <Text>This decision was superseded. It is context, not a live commitment.</Text>
        </SectionMessage>
      ) : null}

      <Banner result={result} view={view} />
      <ProgressRegion busy={busy} step={step} total={total} />

      {evidence.length ? <EvidenceTable rows={evidence} /> : null}

      {view === 'empty' ? (
        <Stack space="space.100">
          <Text>No decision has been recorded on this page.</Text>
          <Textfield
            name="statement"
            label="What was decided?"
            placeholder="Max 500 characters"
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
            isRequired
          />
          <Button appearance="primary" isDisabled={busy || !statement.trim()} onClick={() => run('recordDecision', { statement })}>
            Record this decision
          </Button>
        </Stack>
      ) : null}

      {view === 'unsealed' ? (
        <Stack space="space.100">
          <Textfield
            name="statement"
            label="What was decided?"
            placeholder="Max 500 characters"
            value={statement || data?.draft?.statement || ''}
            onChange={(event) => setStatement(event.target.value)}
            isRequired
          />
          {!graphReady ? (
            <Text size="small">Evidence is being assembled from Teamwork Graph. The seal button stays disabled until it is ready.</Text>
          ) : null}
          <Button
            appearance="primary"
            isDisabled={busy || !graphReady || !(statement || data?.draft?.statement || data?.statement)}
            onClick={() => run('seal', { statement: statement || data?.draft?.statement || data?.statement }, { total: evidence.length })}
          >
            Seal decision
          </Button>
          <Button isDisabled={busy} onClick={() => pollEvidence(0)}>Refresh evidence</Button>
        </Stack>
      ) : null}

      {view === 'sealed' ? (
        <Stack space="space.100">
          <Button appearance="primary" isDisabled={busy} onClick={() => run('check', {}, { total: data?.evidenceCount })}>Check decision</Button>
          <Button isDisabled={busy} onClick={() => run('reconfirm')}>Record re-confirmation</Button>
          <Textfield
            name="successor"
            label="Successor decision id"
            value={successor}
            onChange={(event) => setSuccessor(event.target.value)}
          />
          <Button isDisabled={busy || !successor.trim()} onClick={() => run('supersede', { supersededBy: successor })}>
            Mark as superseded
          </Button>
          <Button isDisabled={busy} onClick={async () => {
            setBusy(true);
            try { setSealRecord(await invokeApp('getSealRecord', { pageId })); }
            finally { setBusy(false); }
          }}>View seal record</Button>
        </Stack>
      ) : null}

      {sealRecord && sealRecord.status === 'ok' ? (
        <Box>
          <Text as="span" size="small">
            {`Sealed at ${sealRecord.sealedAt} · hash ${sealRecord.hashPrefix}… · version ${sealRecord.version}`}
          </Text>
        </Box>
      ) : null}

      {isSample ? (
        <SectionMessage appearance="discovery" title="Sample data">
          <Stack space="space.100">
            <Text size="small">Sample data is installed on this page. The helper changes real data through the Jira and Confluence REST APIs.</Text>
            <Inline space="space.100">
              <Button isDisabled={busy} onClick={() => run('simulate')}>Simulate change (demo data)</Button>
              <Button isDisabled={busy} onClick={() => run('loadSample')}>Load sample</Button>
              <Button isDisabled={busy} onClick={() => { if (pollRef.current) clearTimeout(pollRef.current); run('removeSample'); }}>Remove sample data</Button>
            </Inline>
          </Stack>
        </SectionMessage>
      ) : (
        <Button isDisabled={busy} onClick={async () => {
          setGraphReady(false);
          await run('loadSample');
          pollEvidence(0);
        }}>Load sample</Button>
      )}
    </Stack>
  );
};

// desig §3.2: any uncaught error renders a recoverable state, never a blank modal.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <Stack space="space.200">
          <SectionMessage appearance="error" title="Something went wrong">
            <Text>{this.state.error?.message || 'The app could not render.'}</Text>
          </SectionMessage>
          <Button onClick={() => { this.setState({ error: null }); }}>Retry</Button>
        </Stack>
      );
    }
    return this.props.children;
  }
}

ForgeReconciler.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
