struct Hear{
 const SherpaOnnxOfflineRecognizer*rec=nullptr;
 ~Hear(){if(rec)SherpaOnnxDestroyOfflineRecognizer(rec);}
 bool init(){
  if(rec)return true;
  Str model=add(resource,@"model.int8.onnx"),tokens=add(resource,@"tokens.txt");
  if(![NSFileManager.defaultManager fileExistsAtPath:model])return false;
  SherpaOnnxOfflineRecognizerConfig cfg={};
  cfg.feat_config.sample_rate=16000; cfg.feat_config.feature_dim=80;
  cfg.model_config.sense_voice.model=model.UTF8String; cfg.model_config.sense_voice.language="en";cfg.model_config.sense_voice.use_itn=1;
  cfg.model_config.tokens=tokens.UTF8String;cfg.model_config.provider="cpu";cfg.model_config.num_threads=4;cfg.decoding_method="greedy_search";
  rec=SherpaOnnxCreateOfflineRecognizer(&cfg);return rec!=nullptr;
 }
 Str hearData(NSData*data){
   if(data.length<128||data.length>5000000)return @"";
   const unsigned char*z=(const unsigned char*)data.bytes;
   if(memcmp(z,"RIFF",4)||memcmp(z+8,"WAVE",4))return @"";
   unsigned int sr=0,n=0;const unsigned char*raw=nullptr;
   auto u32=[](const unsigned char*p){unsigned int v;memcpy(&v,p,4);return v;};
   for(size_t i=12;i+8<=data.length;){
    size_t size=u32(z+i+4);if(size>data.length-i-8)break;
    if(!memcmp(z+i,"fmt ",4)&&size>=16){
     if((z[i+8]!=1&&z[i+8]!=254)||z[i+10]!=1||z[i+22]!=16)return @"";
     sr=u32(z+i+12);
    }
    if(!memcmp(z+i,"data",4)){raw=z+i+8;n=(unsigned int)size/2;}
    i+=8+size+(size&1);
   }
   if(!raw||sr<8000||sr>96000||n<sr/6||n>sr*26||!init())return @"";
   vector<float> input(n+sr/4);
   float peak=0;
   for(size_t j=0;j<n;j++){short v;memcpy(&v,raw+2*j,2);float p=v/32768.f;peak=max(peak,fabsf(p));input[j+sr/8]=p;}
   if(peak<.0025)return @"";
   const auto*stream=SherpaOnnxCreateOfflineStream(rec);
   SherpaOnnxAcceptWaveformOffline(stream,sr,input.data(),(int)input.size());
   SherpaOnnxDecodeOfflineStream(rec,stream);auto*result=SherpaOnnxGetOfflineStreamResult(stream);
   Str answer=result&&result->text?[NSString stringWithUTF8String:result->text]:@"";
   if(result)SherpaOnnxDestroyOfflineRecognizerResult(result);
   SherpaOnnxDestroyOfflineStream(stream);return [answer stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
 }
};
