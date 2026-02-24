import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import Parser from 'rss-parser';
import { Builder } from 'xml2js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const app = express();
const port = 3001;
const DB_FILE = path.join(__dirname, '../data/pipes.json');

// Ensure data directory exists
if (!fs.existsSync(path.dirname(DB_FILE))) {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
}
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({}));
}

app.use(cors());
app.use(bodyParser.json());

const parser = new Parser();
const xmlBuilder = new Builder({ renderOpts: { 'pretty': true }, xmldec: { 'version': '1.0', 'encoding': 'UTF-8' } });

interface Node {
  id: string;
  type: string;
  data: any;
}

interface Edge {
  source: string;
  target: string;
}

interface PipeDefinition {
  nodes: Node[];
  edges: Edge[];
}

async function executePipe(pipe: PipeDefinition) {
  const nodeMap = new Map(pipe.nodes.map(n => [n.id, n]));
  const dependencies = new Map<string, string[]>();
  pipe.edges.forEach(e => {
    if (!dependencies.has(e.target)) dependencies.set(e.target, []);
    dependencies.get(e.target)?.push(e.source);
  });

  const results = new Map<string, any>();
  const visited = new Set<string>();
  const executionOrder: string[] = [];
  
  function visit(nodeId: string) {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      (dependencies.get(nodeId) || []).forEach(visit);
      executionOrder.push(nodeId);
  }

  pipe.nodes.forEach(n => visit(n.id));

  for (const nodeId of executionOrder) {
    const node = nodeMap.get(nodeId)!;
    const inputs = (dependencies.get(nodeId) || []).map(id => results.get(id)).flat();

    try {
        switch (node.type) {
        case 'rssInput':
            if (node.data.url) {
                const feed = await parser.parseURL(node.data.url);
                results.set(nodeId, feed.items.map(item => ({
                    ...item,
                    content: item.contentSnippet || item.content,
                    source: feed.title,
                    sourceUrl: node.data.url
                })));
            } else { results.set(nodeId, []); }
            break;
        case 'filter':
            const keyword = node.data.keyword?.toLowerCase() || '';
            const field = node.data.field || 'title';
            results.set(nodeId, inputs.filter((item: any) => {
                if (field === 'any') {
                    return Object.values(item).some(val => 
                        val?.toString().toLowerCase().includes(keyword)
                    );
                }
                const val = item[field]?.toString().toLowerCase() || '';
                return val.includes(keyword);
            }));
            break;
        case 'limit':
            results.set(nodeId, inputs.slice(0, node.data.limit || 10));
            break;
        case 'output':
             results.set(nodeId, inputs);
             break;
        default:
            results.set(nodeId, inputs);
        }
    } catch (err) {
        console.error(`Error in node ${nodeId}:`, err);
        results.set(nodeId, []);
    }
  }
  
  const outputNode = pipe.nodes.find(n => n.type === 'output');
  return outputNode ? results.get(outputNode.id) : results.get(executionOrder[executionOrder.length - 1]);
}

// API: Run pipe (Preview)
app.post('/api/run', async (req, res) => {
  const result = await executePipe(req.body);
  res.json(result);
});

// API: Discover fields from RSS
app.get('/api/discover', async (req, res) => {
    const url = req.query.url as string;
    if (!url) return res.status(400).json({ error: 'URL required' });
    try {
        const feed = await parser.parseURL(url);
        if (feed.items.length > 0) {
            const keys = Object.keys({
                ...feed.items[0],
                content: feed.items[0].contentSnippet || feed.items[0].content,
                source: feed.title
            });
            res.json({ keys });
        } else {
            res.json({ keys: ['title', 'link', 'content', 'pubDate', 'source'] });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch feed' });
    }
});

// API: Save pipe
app.post('/api/save', (req, res) => {
    const id = crypto.randomUUID();
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    db[id] = req.body;
    fs.writeFileSync(DB_FILE, JSON.stringify(db));
    res.json({ id });
});

// API: Get Pipe as RSS
app.get('/api/pipe/:id', async (req, res) => {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    const pipe = db[req.params.id];
    if (!pipe) return res.status(404).send('Pipe not found');

    const items = await executePipe(pipe);
    
    const rss = {
        rss: {
            $: { version: '2.0' },
            channel: {
                title: 'Modern Pipes Result',
                description: 'Generated by Modern Pipes',
                link: 'http://localhost:8080',
                item: items.map((item: any) => ({
                    title: item.title,
                    link: item.link,
                    description: item.content,
                    pubDate: item.pubDate
                }))
            }
        }
    };

    res.set('Content-Type', 'text/xml');
    res.send(xmlBuilder.buildObject(rss));
});

app.listen(port, () => console.log(`Modern Pipes Server running on port ${port}`));
