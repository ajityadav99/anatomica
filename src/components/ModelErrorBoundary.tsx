'use client';

import { Component, Suspense, type ReactNode } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * ModelErrorBoundary: keeps one failed 3D model download from crashing the
 * whole app.
 *
 * On a real network (mobile data, Wi-Fi switching) an individual .glb fetch
 * can fail. useLoader caches that failure and re-throws it on every render,
 * and without a boundary React unmounts the entire page.
 *
 * This boundary catches the error, evicts the failed URL from the loader
 * cache, and remounts its children after a short back-off so the file is
 * fetched again. After MAX_RETRIES it gives up and renders nothing, so only
 * that one system is missing while the rest of the scene keeps working.
 *
 * Each boundary also has its own Suspense, so one slow system does not hide
 * the others while it loads.
 */

const MAX_RETRIES = 3;

interface Props {
  name: string;
  children: ReactNode;
}

interface State {
  failed: boolean;
  attempt: number;
}

function evictFailedUrl(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  // three's loaders report "Could not load <url>: <reason>"
  const match = message.match(/Could not load (\S+?):/);
  if (match) {
    useLoader.clear(GLTFLoader, match[1]);
  }
}

export default class ModelErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, attempt: 0 };
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    evictFailedUrl(error);
    const { attempt } = this.state;
    if (attempt >= MAX_RETRIES) {
      console.warn(`[${this.props.name}] could not load after ${MAX_RETRIES} retries; skipping it.`, error);
      return;
    }
    console.warn(`[${this.props.name}] model failed to load, retrying (${attempt + 1}/${MAX_RETRIES})`, error);
    this.retryTimer = setTimeout(() => {
      this.setState({ failed: false, attempt: attempt + 1 });
    }, 1500 * (attempt + 1));
  }

  componentWillUnmount() {
    if (this.retryTimer) clearTimeout(this.retryTimer);
  }

  render() {
    if (this.state.failed) return null;
    return (
      <Suspense key={this.state.attempt} fallback={null}>
        {this.props.children}
      </Suspense>
    );
  }
}
