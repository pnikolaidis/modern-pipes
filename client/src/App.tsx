import FlowEditor from './components/FlowEditor';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header" style={{ padding: '10px', background: '#282c34', color: 'white', display: 'flex', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '1.2rem' }}>Modern Pipes</h1>
      </header>
      <main style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <FlowEditor />
      </main>
    </div>
  );
}

export default App;
