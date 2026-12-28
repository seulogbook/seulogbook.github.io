import sherpa_onnx,sys,soundfile as sf,glob,numpy as np
d=glob.glob('sherpa-onnx-whisper-small')[0]+'/small'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'-encoder.int8.onnx',decoder=d+'-decoder.int8.onnx',tokens=d+'-tokens.txt',language='pt',num_threads=2)
for f in sys.argv[1:]:
    a,s=sf.read(f,dtype='float32'); a=a if a.ndim==1 else a.mean(1); P=int(s*14)
    for i in range(0,len(a),P):
        st=r.create_stream(); st.accept_waveform(s,a[i:i+P+s//2]); r.decode_stream(st); print(f,i//s,'=>',st.result.text)
