import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

export default memo(({ data, isConnectable }: any) => {
  return (
    <div className="rss-node" style={{ border: '1px solid #777', padding: '10px', borderRadius: '5px', background: '#fff' }}>
      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>RSS Input</div>
      <input 
        className="nodrag" 
        type="text" 
        placeholder="Feed URL" 
        defaultValue={data.url} 
        onChange={(evt) => data.onChange(evt.target.value)} 
        style={{ width: '100%' }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        isConnectable={isConnectable}
      />
    </div>
  );
});
