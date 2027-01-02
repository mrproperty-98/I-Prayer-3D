import numpy as np,onnx,onnxruntime as ort,soundfile as sf,subprocess
from onnx import numpy_helper as nh
_W={t.name:nh.to_array(t) for t in onnx.load('melspectrogram.onnx').graph.initializer}
TINGKAP=_W['0.stft.conv_real.weight'][0,0].astype('float32');MEL=_W['1.melW'].astype('float32')
def mel(y): # y float -1..1 → [bingkai,32]; sama dengan model asal kecuali had -80 dB relatif
    x=y.astype('float32')*32767;n=(len(x)-512)//160+1;F=np.lib.stride_tricks.sliding_window_view(x,512)[::160][:n]*TINGKAP
    p=np.abs(np.fft.rfft(F,axis=1))**2;return (10*np.log10(np.maximum(p.astype('float32')@MEL,1.))/10+2).astype('float32') # lantai 0 dB
def _sesi(n=1):o=ort.SessionOptions();o.intra_op_num_threads=n;return ort.InferenceSession('embedding_model.onnx',o,providers=['CPUExecutionProvider'])
S=_sesi()
def benam(M): # [b,T,32] → [b,(T-76)//8+1,96]
    b,T,_=M.shape;k=(T-76)//8+1;X=np.stack([M[:,i*8:i*8+76] for i in range(k)],1).reshape(b*k,76,32,1);O=[S.run(None,{'input_1':X[i:i+256]})[0].reshape(-1,96) for i in range(0,len(X),256)];return np.concatenate(O).reshape(b,k,96)
def muat(f,sr=16000):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'f4')
