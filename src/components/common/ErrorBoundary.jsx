import { Component } from 'react';
import { RotateCw, TriangleAlert } from 'lucide-react';
import { Button, Empty } from './ui.jsx';

/** Keeps one broken screen from blanking the whole app. Give it a `key` that changes to clear the error. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Empty icon={TriangleAlert} title="This screen didn’t load" text="Reload to try again. Anything you already saved is safe.">
        <Button icon={RotateCw} onClick={() => location.reload()}>Reload</Button>
      </Empty>
    );
  }
}
