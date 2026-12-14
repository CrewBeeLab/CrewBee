import { defineTool } from '@deepseek-ai/dsh-tools';
import { NativeToolRegistry } from '@deepseek-ai/dsh-tools/pipeline';
import { mount } from './mount.mjs';
export const name = 'crewbee-deepseek-harness';
export const inject = ['tools', 'systemPrompt', 'subagents', 'agentPresets', 'sessionQuery'];
export function apply(ctx, config) { return mount(ctx, config, defineTool, NativeToolRegistry); }
