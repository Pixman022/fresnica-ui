import assert from 'node:assert/strict';

// Exercise dormant validation branches in Node without shipping a browser mode switch.
export function fullInputTestSource(source) {
    const publicMode = 'const quick = () => true;';
    assert(source.includes(publicMode), 'Public Flow 1.1 must default to Quick review');
    return source.replace(publicMode, 'const quick = () => false;');
}
