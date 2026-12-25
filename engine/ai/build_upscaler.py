"""Turn the official Real-ESRGAN anime-video weights (BSD-3) into an ONNX file without needing PyTorch.
The .pth is only read with a locked-down unpickler: nothing but plain tensors is accepted."""
import sys, zipfile, pickle, collections, os
import numpy as np, onnx
from onnx import helper as h, TensorProto as T, numpy_helper as nh
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.ai', 'models'); z = zipfile.ZipFile(os.path.join(M, 'realesr-animevideov3.pth')); root = z.namelist()[0].split('/')[0]
class Kind: dtype = np.float32
class U(pickle.Unpickler):
    def find_class(self, m, n):
        if (m, n) == ('collections', 'OrderedDict'): return collections.OrderedDict
        if (m, n) == ('torch._utils', '_rebuild_tensor_v2'): return lambda s, off, size, stride, *a: (np.lib.stride_tricks.as_strided(s[off:], size, [x * 4 for x in stride]) if size else s[off:off + 1]).copy()
        if (m, n) == ('torch', 'FloatStorage'): return Kind
        raise pickle.UnpicklingError(f'blocked {m}.{n}')
    def persistent_load(self, p): return np.frombuffer(z.read(f'{root}/data/{p[2]}'), p[1].dtype)
sd = U(z.open(f'{root}/data.pkl')).load(); sd = sd.get('params', sd); ids = sorted({int(k.split('.')[1]) for k in sd}); nodes, init, x = [], [], 'x'
for i in ids:
    w = sd[f'body.{i}.weight']; o = f'o{i}'
    if w.ndim == 4: init += [nh.from_array(w, f'w{i}'), nh.from_array(sd[f'body.{i}.bias'], f'b{i}')]; nodes.append(h.make_node('Conv', [x, f'w{i}', f'b{i}'], [o], kernel_shape=[3, 3], pads=[1, 1, 1, 1]))
    else: init.append(nh.from_array(w.reshape(-1, 1, 1), f'w{i}')); nodes.append(h.make_node('PRelu', [x, f'w{i}'], [o]))
    x = o
init.append(nh.from_array(np.array([1, 1, 4, 4], np.float32), 'sc'))
nodes += [h.make_node('DepthToSpace', [x], ['ps'], blocksize=4, mode='CRD'), h.make_node('Resize', ['x', '', 'sc'], ['up'], mode='nearest', coordinate_transformation_mode='asymmetric', nearest_mode='floor'), h.make_node('Add', ['ps', 'up'], ['big']), h.make_node('Clip', ['big', 'lo', 'hi'], ['y'])]
init += [nh.from_array(np.float32(0), 'lo'), nh.from_array(np.float32(1), 'hi')]
g = h.make_graph(nodes, 'up', [h.make_tensor_value_info('x', T.FLOAT, [1, 3, None, None])], [h.make_tensor_value_info('y', T.FLOAT, [1, 3, None, None])], init); m = h.make_model(g, opset_imports=[h.make_opsetid('', 13)]); m.ir_version = 8; onnx.checker.check_model(m); onnx.save(m, os.path.join(M, 'anime_x4.onnx')); print('ok', len(ids), 'layers')
