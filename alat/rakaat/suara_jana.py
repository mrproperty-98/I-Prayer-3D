# Jana sebutan latihan dengan suara Piper (sumber terbuka). python3 suara_jana.py <bahagian> <jumlah bahagian> serentak, kemudian python3 suara_jana.py gabung <jumlah bahagian>
import json,glob,random,sys,os,numpy as np,onnxruntime as ort,soundfile as sf
jm=int(sys.argv[2])
if sys.argv[1]=='gabung':
    A=[np.load(f'jana/b{i}.npy') for i in range(jm)];M=[];m=0
    for i in range(jm):M+=[(*x[:4],x[4]+m,x[5]) for x in json.load(open(f'jana/b{i}.json'))];m+=len(A[i])
    np.save('jana/0.npy',np.concatenate(A));json.dump(M,open('jana/0.json','w'));print(len(M),m/960000,'minit');sys.exit()
bh=int(sys.argv[1]);random.seed(100+bh);np.random.seed(bh)
# I: penutur Inggeris (LibriTTS, 904 orang); U: suara yang ada vokal tulen dan r getar
P={'takbir':{'I':['ɑːlˈɑːhuː ˈækbɑːɹ','ʌlˈɑːhu ˈʌkbʌɹ','ɐlˈɔːhuː ˈɑːkbɔːɹ','ɑːlˈɑːːːhuː ˈɑːkbɑːɹ','ʌlˈɔːːhu ˈækbɑːːɹ','ɑːlˈɑːhʊ ˈɑːkbəɹ','ʌlˈɔːhʊ wˈækbɑːɹ'],
  'U':['ʔalˈlaːhu ˈʔakbar','alˈlahu ˈakbar','alˈlaːːhu ˈakbar','alˈlaːhu ˈakbaːr','alˈlahuː ˈakbar','olˈlohu ˈakbar','alˈlaːːːhu ˈakbar']},
 'samia':{'I':['sˈæmiʔˌʌlɑːhu lˈɪmʌn hˈæmɪdʌ','sˈʌmiːʔˈʌlɔːhuː lˈiːmæn hˈɑːmiːdə','sˈɑːmiːɐlˈɑːhuː lˈɪmæn hˈæmɪdˌʌh','sˈæmi ʌlˈɑːːhu lˈɪmʌn hˈʌmidʌ','sˈʌmɪɡ ʌlˈɔːhu lˈiːmʌn hˈæmidɐ'],
  'U':['samiʔalˈlaːhu limanˈ hamidah','samiʕa lˈlaːhu liman ˈħamidah','samiˈalˈlahu liman ˈhamidah','samiʔalˈlaːːhu liman haˈmidah','sami alˈlahu liman ˈhamida']},
 'rabbana':{'I':['ɹʌbbˈʌnɑː lˈʌkʌl hˈʌmd','ɹʌbˈænɑː wʌlˈækæl hˈæmd','ɹɑːbˈɑːnɑː lˈækæl hˈæmdu','ɹˈɑːbɑːnɑː wˈʌ lˈʌkʌl hˈɑːmd','ɹʌbˈʌnɑːː lˈækʌl hˈʌmd'],
  'U':['rabˈbanaː lakal ˈhamd','rabˈbana wa lakal ˈhamd','rabˈbanaː wa lakal ˈħamd','rabˈbana lakal ˈhamdu','rabˈbanaːː lakal ˈhamd']},
 'salam':{'I':['ʌssʌlˈɑːmu ʌlˈaɪkʊm wʌɹˈʌhmʌtˌulˈɑː','ɑːsɑːlˈɑːmuː ɑːlˈeɪkʊm wɑːɹˈɑːhmɑːtuːlˈɑː','æsælˈɑːmuː ælˈaɪkuːm wæɹˈæhmætuːlˈɑːh','ʌsʌlˈɑːːmu ʌlˈaɪkum wʌɹˈʌhmʌtʊlˈɔː','ʌssʌlˈɑːmu ʌlˈaɪkʊm','ʌssʌlˈɑːmu ʌlˈaɪkʊm wʌɹˈʌhmʌtˌulˈɑːhi wˌʌbʌɹˌʌkˈɑːtuː'],
  'U':['asːaˈlaːmu ʕaˈlajkum waraħmatulˈlaːh','asːaˈlaːmu ʔaˈlajkum warahmatulˈlah','asalaˈmu alaˈikum warahmatulˈlaːh','asːaˈlaːːmu aˈlajkum warahmatulˈlaːːh','asːaˈlaːmu aˈlajkum','asːaˈlaːmu aˈlajkum warahmatulˈlaːhi wabaraˈkaːtuh']}}
N={'I':['bˈɪsmɪlˌɑː ɪɹɹˈɑːhmɑːn ɪɹɹˈɑːhiːm','ʌlhˈʌmdu lˈɪllɑːhi ɹˈʌbbɪl ˈɑːlʌmiːn','ɑːɹɹˈɑːhmɑːn ɪɹɹˈɑːhiːm','mˈɑːlɪki jˈaʊmɪddˌiːn','iːjˈɑːkʌ nˈʌʔbʊdu wʌ iːjˈɑːkʌ nˈʌstʌiːn','ɪhdˈɪnʌs sɪɹˈɑːtʌl mˈʊstʌkiːm','sɪɹˈɑːtʌl lˈʌðiːnʌ ʌnˈʌmtʌ ʌlˈaɪhɪm','ɡˈeɪɹɪl mˈʌɡduːbi ʌlˈaɪhɪm wʌlʌd dˈɑːliːn','ˈɑːmiːːn','sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌðiːmi wˌʌbihˈʌmdɪh','sˈʊbhɑːnʌ ɹˈʌbbijʌl ˈʌʔlɑː wˌʌbihˈʌmdɪh','ɹˈʌbbɪɡfˌɪɹliː wˈʌɹhʌmniː wˈʌdʒbʊɹniː','ʌttʌhijˈɑːtul mˈʊbɑːɹʌkˌɑːtu sˌʌlʌwˈɑːtu','ʌssʌlˈɑːmu ʌlˈaɪkʌ ˈaɪjuhʌn nˈʌbijuː','ʌssʌlˈɑːmu ʌlˈaɪnɑː wʌ ʌlˈɑː ɪbˈɑːdɪlɑː','ˈʌʃhʌdu ˈʌllɑː ɪlˈɑːhʌ ɪllˈʌlɑː','wʌ ˈʌʃhʌdu ˈʌnnʌ mˈuhʌmmʌdʌɹ ɹˈʌsuːlˈʊlɑː','ʌlˈɑːhummʌ sˈɑːlli ʌlˈɑː mˈuhʌmmʌd','kʌmˈɑː sˈʌllaɪtʌ ʌlˈɑː ɪbɹˈɑːhiːm','ʌlˈɑːhu ˈʌkbʌɹu kʌbˈiːɹʌ','wʌlhˈʌmdulɪlˌɑːhi kʌθˈiːɹʌ','kˈʊl hˈuːwʌlˌɑːhu ˈɑːhʌd','ʌlˈɑːhus sˈɑːmʌd','lˈʌm jˈʌlɪd wʌlˈʌm jˈuːlʌd','ɪnnˈɑː ʌʔtˈaɪnɑːkʌl kˈaʊθʌɹ','ɹʌbbˈʌnɑː ˈɑːtinɑː fˈɪddʊnjʌ hˈʌsʌnʌ','ʌlˈɑːhummʌh dˈɪniː fˈiːmʌn hʌdˈaɪt','ʌlˈɑːhuː','ˈækbɑːɹ','ʌlˈɑː','sˈæmiʔˌʌ','wʌ ɹˈʌhmʌtˌulɑːhi wˌʌbʌɹʌkˈɑːtuh','ɹʌbbˈʌnɑː','wʌl hˈʌmd','ðə kwˈɪk bɹˈaʊn fˈɑːks','wˈɛɹ ɑːɹ juː ɡˈoʊɪŋ tənˈaɪt','ˈoʊpən ðə dˈoːɹ plˈiːz','tˈɛl mʌm aɪ wˈɪl biː lˈeɪt','ʃˈiː sˈɛd ɪt wʌz ˈoʊkeɪ'],
 'U':['bismilˈlaːhi rːahˈmaːni rːaˈhiːm','alˈhamdu lilˈlaːhi rabːil ʕaːlaˈmiːn','arːahˈmaːni rːaˈhiːm','ˈmaːliki jawmidˈdiːn','iˈjːaːka ˈnaʕbudu wa iˈjːaːka nastaˈʕiːn','ihˈdina sːiˈraːtal mustaˈqiːm','siˈraːtal laˈðiːna anˈʕamta ʕaˈlajhim','ʔaːˈmiːːn','subˈhaːna rabːijal aˈðiːmi wabiˈhamdih','subˈhaːna rabːijal ˈaʕlaː wabiˈhamdih','rabːiɡˈfirliː warˈhamniː wadʒˈburniː','atːahijˈjaːtul mubaːraˈkaːtus salaˈwaːtu','asːaˈlaːmu ʕaˈlajka ajːuhan naˈbijːu','asːaˈlaːmu ʕaˈlajnaː waʕalaː ʕiˈbaːdilːaːh','ˈaʃhadu alːaː iˈlaːha ˈilːalːaːh','waˈaʃhadu anːa muˈhamːadar raˈsuːlulˈlaːh','alˈlaːhumːa ˈsalːi ʕalaː muˈhamːad','kamaː salˈlajta ʕalaː ibˈraːhiːm','alˈlaːhu ˈakbaru kaˈbiːraː','walˈhamdu lilˈlaːhi kaˈθiːraː','qul huwalˈlaːhu ˈahad','alˈlaːhu sˈsamad','lam ˈjalid walam ˈjuːlad','inːaː aʕˈtajnaːkal ˈkawθar','rabˈbanaː ˈaːtinaː fidːunja haˈsanah','alˈlaːhumːah ˈdiniː fiːman haˈdajt','alˈlaːhu','ˈakbar','ˈsamiʕa','warahmatulˈlaːhi wabaraˈkaːtuh','rabˈbanaː','lakal ˈhamd','selaˈmat ˈpaɡi ˈapa ˈkabar','ˈtolong ˈtutup ˈpintu ˈitu','mama ˈada di ˈdapur','ˈdʒangan ˈbisiŋ ˈajah ˈsedang soˈlat']}
S={}
for f in glob.glob('suara-piper/*.onnx'):
    n=f[12:-5];o=ort.SessionOptions();o.intra_op_num_threads=1;S[n]=(f,json.load(open(f[:-5]+'.json')),o)
sesi={}
def sebut(n,fon,sid,laju,ns,nw):
    f,c,o=S[n]
    if n not in sesi:sesi.clear() if n!='libri' and len(sesi)>2 else None;sesi[n]=ort.InferenceSession(f,o,providers=['CPUExecutionProvider'])
    m=c['phoneme_id_map'];i=[*m['^'],0]
    for ch in fon:
        if ch in m:i+= [*m[ch],0]
    i+=m['$'];x={'input':np.array([i],'int64'),'input_lengths':np.array([len(i)],'int64'),'scales':np.array([ns,laju,nw],'float32')}
    if c['num_speakers']>1:x['sid']=np.array([sid],'int64')
    return sesi[n].run(None,x)[0].squeeze(),c['audio']['sample_rate']
import librosa
os.makedirs('jana',exist_ok=True)
kerja=[]
lain=[n for n in S if n!='libri']
for c in P:
    kerja+=[('libri',c,'I')]*420+[(n,c,'U') for n in lain for _ in range(16)]
kerja+=[('libri','lain','I')]*900+[(n,'lain','U') for n in lain for _ in range(45)]
kerja=sorted(kerja[bh::jm],key=lambda k:k[0]);A=[];M=[];m=0
for j,(n,c,t) in enumerate(kerja):
    fon=random.choice((N if c=='lain' else P[c])[t]);sid=random.randrange(S[n][1]['num_speakers']) if S[n][1]['num_speakers']>1 else 0
    y,sr=sebut(n,fon,sid,random.choice([.75,.9,1,1.15,1.3,1.6,2]),random.uniform(.4,.9),random.uniform(.5,1));y=librosa.resample(y,orig_sr=sr,target_sr=16000,res_type='soxr_lq');y=y/(abs(y).max()+1e-6)*.8
    A.append((y*32767).astype('int16'));M.append((n,c,sid,fon,m,len(y)));m+=len(y)
    if j%100==0:print(j,len(kerja),flush=True)
np.save(f'jana/b{bh}.npy',np.concatenate(A));json.dump(M,open(f'jana/b{bh}.json','w'));print('siap',m/16000/60,'minit')
