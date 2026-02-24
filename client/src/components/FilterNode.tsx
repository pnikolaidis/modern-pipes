import { memo, useState, useEffect } from 'react';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import axios from 'axios';

export default memo(({ id, data, isConnectable }: any) => {
  const [discoveredFields, setDiscoveredFields] = useState<string[]>(['title', 'content', 'source', 'link', 'pubDate', 'any']);
  const { getNodes, getEdges } = useReactFlow();

  useEffect(() => {
    const findUpstreamRSS = () => {
        const edges = getEdges();
        const nodes = getNodes();
        
        // Find edges pointing to this node
        const inputEdges = edges.filter(e => e.target === id);
        for (const edge of inputEdges) {
            const sourceNode = nodes.find(n => n.id === edge.source);
            if (sourceNode?.type === 'rssInput' && sourceNode.data.url) {
                return sourceNode.data.url;
            }
        }
        return null;
    };

    const url = findUpstreamRSS();
    if (url && typeof url === 'string') {
        axios.get(`/api/discover?url=${encodeURIComponent(url)}`)
            .then(res => {
                if (res.data.keys) {
                    setDiscoveredFields([...new Set([...res.data.keys, 'any'])]);
                }
            })
            .catch(err => console.error("Discovery failed", err));
    }
  }, [id, getNodes, getEdges]);

  return (
    <div className="filter-node" style={{ border: '1px solid #777', padding: '10px', borderRadius: '5px', background: '#eef' }}>
      <Handle
        type="target"
        position={Position.Top}
        isConnectable={isConnectable}
      />
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Filter</div>
      <div>
        <label style={{display: 'block', fontSize: '10px'}}>Field:</label>
        <input 
          list={`fields-${id}`}
          className="nodrag" 
          defaultValue={data.field || 'title'} 
          onChange={(evt) => data.onFieldChange(evt.target.value)}
          style={{ width: '100%', marginBottom: '5px', padding: '2px', boxSizing: 'border-box' }}
          placeholder="Select or type field"
        />
        <datalist id={`fields-${id}`}>
          {discoveredFields.map(field => (
              <option key={field} value={field}>{field}</option>
          ))}
        </datalist>
        <label style={{display: 'block', fontSize: '10px'}}>Contains:</label>
        <input 
          className="nodrag" 
          type="text" 
          placeholder="Keyword" 
          defaultValue={data.keyword} 
          onChange={(evt) => data.onKeywordChange(evt.target.value)}
          style={{ width: '100%' }}
        />
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={isConnectable}
      />
    </div>
  );
});
