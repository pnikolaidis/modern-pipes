import { useState, useCallback } from 'react';
import {
  ReactFlow,
  addEdge,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  BackgroundVariant
} from '@xyflow/react';
import type { Node, Edge, Connection } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import axios from 'axios';

import RSSNode from './RSSNode';
import FilterNode from './FilterNode';
import OutputNode from './OutputNode';
import LimitNode from './LimitNode';

const nodeTypes = {
  rssInput: RSSNode,
  filter: FilterNode,
  output: OutputNode,
  limit: LimitNode,
};

const initialNodes: Node[] = [
  { 
    id: '1', 
    type: 'rssInput', 
    position: { x: 250, y: 5 }, 
    data: { url: 'https://news.ycombinator.com/rss' } 
  },
  { 
    id: '2', 
    type: 'output', 
    position: { x: 250, y: 200 }, 
    data: { label: 'Output' } 
  }
];

const initialEdges: Edge[] = []; // No initial connection

export default function FlowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  const onSave = async () => {
    setLoading(true);
    try {
      const payloadNodes = nodes.map(n => {
          const { onChange, onFieldChange, onKeywordChange, onLimitChange, ...restData } = n.data;
          return { ...n, data: restData };
      });
      const response = await axios.post('/api/save', { nodes: payloadNodes, edges });
      setSavedId(response.data.id);
    } catch (error) {
      console.error("Error saving pipe:", error);
    } finally {
      setLoading(false);
    }
  };
  const onConnect = useCallback((params: Connection) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  // We need to keep the node data in sync for the execution
  const updateNodeData = (nodeId: string, dataKey: string, value: any) => {
      setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          node.data = { ...node.data, [dataKey]: value };
        }
        return node;
      })
    );
  };

  // Inject handlers into initial nodes (and new ones)
  const processedNodes = nodes.map(node => {
      if (node.type === 'rssInput') {
          return {
              ...node,
              data: {
                  ...node.data,
                  onChange: (val: string) => updateNodeData(node.id, 'url', val)
              }
          }
      }
      if (node.type === 'filter') {
          return {
              ...node,
              data: {
                  ...node.data,
                  onFieldChange: (val: string) => updateNodeData(node.id, 'field', val),
                  onKeywordChange: (val: string) => updateNodeData(node.id, 'keyword', val)
              }
          }
      }
      if (node.type === 'limit') {
          return {
              ...node,
              data: {
                  ...node.data,
                  onLimitChange: (val: number) => updateNodeData(node.id, 'limit', val)
              }
          }
      }
      return node;
  });

  const onAddNode = (type: string) => {
    const id = `${type}-${nodes.length + 1}`;
    const newNode: Node = {
      id,
      type,
      position: { x: Math.random() * 400, y: Math.random() * 400 },
      data: { label: type },
    };
    
    // Add default handlers
    if (type === 'rssInput') {
        newNode.data = { url: '', onChange: (val: string) => updateNodeData(id, 'url', val) };
    } else if (type === 'filter') {
        newNode.data = { field: 'title', keyword: '', onFieldChange: (val: string) => updateNodeData(id, 'field', val), onKeywordChange: (val: string) => updateNodeData(id, 'keyword', val) };
    } else if (type === 'limit') {
        newNode.data = { limit: 10, onLimitChange: (val: number) => updateNodeData(id, 'limit', val) };
    }

    setNodes((nds) => nds.concat(newNode));
  };

  const onRun = async () => {
    setLoading(true);
    setResult(null);
    try {
      // Prepare the payload
      // We need to strip the handlers from data before sending to JSON
      const payloadNodes = nodes.map(n => {
          const { onChange, onFieldChange, onKeywordChange, onLimitChange, ...restData } = n.data;
          return { ...n, data: restData };
      });

      const response = await axios.post('/api/run', {
        nodes: payloadNodes,
        edges
      });
      setResult(response.data);
    } catch (error) {
      console.error("Error running pipe:", error);
      setResult({ error: "Failed to run pipe" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px', background: '#eee', display: 'flex', gap: '10px', borderBottom: '1px solid #ccc' }}>
        <button onClick={() => onAddNode('rssInput')}>Add RSS Input</button>
        <button onClick={() => onAddNode('filter')}>Add Filter</button>
        <button onClick={() => onAddNode('limit')}>Add Limit</button>
        <button onClick={() => onAddNode('output')}>Add Output</button>
        <div style={{ flexGrow: 1 }}></div>
        {savedId && (
            <div style={{ background: '#fff', padding: '5px', borderRadius: '4px', fontSize: '10px' }}>
                Feed URL: <a href={`/api/pipe/${savedId}`} target="_blank">{`${window.location.origin}/api/pipe/${savedId}`}</a>
            </div>
        )}
        <button onClick={onSave} disabled={loading} style={{ fontWeight: 'bold', color: 'blue' }}>
          Save Pipe
        </button>
        <button onClick={onRun} disabled={loading} style={{ fontWeight: 'bold', color: 'green' }}>
          {loading ? 'Running...' : 'Run Preview'}
        </button>
      </div>
      
      <div style={{ flexGrow: 1, display: 'flex' }}>
        <div style={{ flexGrow: 1, position: 'relative' }}>
            <ReactFlow
            nodes={processedNodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            >
            <Controls />
            <MiniMap />
            <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
            </ReactFlow>
        </div>
        
        {result && (
            <div style={{ width: '30%', borderLeft: '1px solid #ccc', padding: '10px', overflow: 'auto', background: '#f9f9f9' }}>
                <h3>Results ({Array.isArray(result) ? result.length : 0})</h3>
                <pre style={{ whiteSpace: 'pre-wrap', fontSize: '11px' }}>
                    {JSON.stringify(result, null, 2)}
                </pre>
            </div>
        )}
      </div>
    </div>
  );
}
