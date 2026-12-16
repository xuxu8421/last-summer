#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>
#include <sherpa-onnx/c-api/c-api.h>
#include <vector>
#include <algorithm>
using namespace std;
typedef NSString* Str;
Str resource;
Str add(Str a,Str b){return [a stringByAppendingPathComponent:b];}
#include "Hear.hpp"
@interface Host:NSObject<NSApplicationDelegate,WKScriptMessageHandler,WKNavigationDelegate,NSWindowDelegate>
@end
@implementation Host {
 NSWindow *window;WKWebView*web;
 AVAudioRecorder*mic; NSURL*file;
 dispatch_queue_t q;Hear stt;NSInteger epoch,turn;BOOL test;
}
-(BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication*)app{return YES;}
-(void)send:(NSInteger)t status:(Str)status text:(Str)text{
 NSData*d=[NSJSONSerialization dataWithJSONObject:@[@(t),status,text?:@""] options:0 error:nil];
 Str js=[NSString stringWithFormat:@"window.heard(...%@)",[[NSString alloc]initWithData:d encoding:NSUTF8StringEncoding]];
 [web evaluateJavaScript:js completionHandler:nil];
}
-(void)cancel{
 epoch++;[mic stop];mic=nil;
 if(file){[NSFileManager.defaultManager removeItemAtURL:file error:NULL];file=nil;}
}
-(void)windowWillClose:(NSNotification*)note{[self cancel];}
-(void)applicationWillTerminate:(NSNotification*)note{[self cancel];}
-(void)applicationDidResignActive:(NSNotification*)note{if(mic){[self cancel];[web evaluateJavaScript:@"if(mode==='voice')stopInput()" completionHandler:nil];}}
-(void)record:(NSInteger)t{
 if(!NSApp.active){[self send:t status:@"error" text:@"麦克风准备好了。回到窗口再点一次。"];return;}
 file=[NSURL fileURLWithPath:add(NSTemporaryDirectory(),[NSString stringWithFormat:@"ls-%@.wav",NSUUID.UUID.UUIDString])];
 NSDictionary *cfg=@{AVFormatIDKey:@(kAudioFormatLinearPCM),AVSampleRateKey:@16000,AVNumberOfChannelsKey:@1,AVLinearPCMBitDepthKey:@16,AVLinearPCMIsFloatKey:@NO,AVLinearPCMIsBigEndianKey:@NO};
 mic=[[AVAudioRecorder alloc]initWithURL:file settings:cfg error:NULL];
 if(![mic prepareToRecord]||![mic recordForDuration:21]){[self cancel];[self send:t status:@"error" text:@"没能启用麦克风。可以打字，或取消后点一句台词。"];return;}
 [self send:t status:@"ready" text:@""];
}
-(void)userContentController:(WKUserContentController*)ctl didReceiveScriptMessage:(WKScriptMessage*)msg{
 if(!msg.frameInfo.mainFrame||![msg.body isKindOfClass:NSDictionary.class])return;
 NSInteger t=[msg.body[@"token"]integerValue];Str a=msg.body[@"action"];
 if([a isEqual:@"cancel"]){[self cancel];return;}
 if([a isEqual:@"start"]){
  [self cancel];turn=t;
  auto p=[AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeAudio];
  if(p==AVAuthorizationStatusAuthorized){[self record:t];return;}
  if(p==AVAuthorizationStatusNotDetermined){
   NSInteger e=epoch;
   [AVCaptureDevice requestAccessForMediaType:AVMediaTypeAudio completionHandler:^(BOOL ok){dispatch_async(dispatch_get_main_queue(),^{
    if(e!=self->epoch)return;
    if(ok)[self record:t];else [self send:t status:@"error" text:@"没有麦克风权限。可以打字或直接点台词。"];
   });}];return;
  }
  [self send:t status:@"error" text:@"未允许麦克风。可在系统设置里打开，或直接打字。"];return;
 }
 if([a isEqual:@"finish"]&&t==turn){
  if(!mic){[self cancel];[self send:t status:@"error" text:@"还没开始录音。取消后可再试。"];return;}
  [mic stop];NSData *audio=[NSData dataWithContentsOfURL:file];[self cancel];NSInteger e=epoch;
  dispatch_async(q,^{@autoreleasepool{
    NSString*res=self->stt.hearData(audio);
    dispatch_async(dispatch_get_main_queue(),^{if(e==self->epoch)[self send:t status:@"done" text:res];});
  }});
 }
}
-(void)webView:(WKWebView*)w decidePolicyForNavigationAction:(WKNavigationAction*)a decisionHandler:(void (^)(WKNavigationActionPolicy))cb{
 cb(a.request.URL.isFileURL?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(void)testAt:(int)idx{
 NSArray *qs=@[@"JSON.stringify([game.id,frame.ids,document.body.scrollHeight,innerHeight,audio.duration,document.querySelectorAll('.row').length])",@"choose(0);choose(0);JSON.stringify([game.id,game.promise,document.body.scrollHeight])",@"choose(0);choose(1);choose(0);choose(0);JSON.stringify([game.id,game.k,document.body.scrollHeight])",@"choose(0);JSON.stringify([game.id,frame.ids,document.body.scrollHeight])",@"choose(0);JSON.stringify([game.id,game.seat,game.broken,document.body.scrollHeight])",@"choose(0);choose(0);choose(0);JSON.stringify([game.id,frame.final,dialog.length,document.body.scrollHeight])",@"fork();choose(1);choose(0);choose(0);JSON.stringify([game.id,game.seat,frame.final,document.body.scrollHeight])",@"restart();choose(1);choose(0);choose(2);choose(2);choose(3);choose(0);choose(0);choose(0);choose(0);JSON.stringify([game.id,game.seat,game.exposed])"];
 if(idx>=qs.count){[NSApp terminate:nil];return;}
 [web evaluateJavaScript:qs[idx] completionHandler:^(id r,NSError*err){
  NSLog(@"PASS? %d %@ %@",idx,r,err);
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW,400*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
   [self->web takeSnapshotWithConfiguration:nil completionHandler:^(NSImage *im,NSError*e){
    NSBitmapImageRep*rep=[[NSBitmapImageRep alloc]initWithData:im.TIFFRepresentation];
    [[rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:[NSString stringWithFormat:@"snap%d.png",idx] atomically:YES];
    [self testAt:idx+1];
   }];
  });
 }];
}
-(void)webView:(WKWebView*)w didFinishNavigation:(WKNavigation*)nav{
 if(test)[w evaluateJavaScript:@"audio.volume=0" completionHandler:^(id r,NSError*err){
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW,650*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self testAt:0];});
 }];
}
-(void)applicationDidFinishLaunching:(NSNotification*)note{
 test=[NSProcessInfo.processInfo.arguments containsObject:@"--qa"];q=dispatch_queue_create("summer.recognition",DISPATCH_QUEUE_SERIAL);
 WKWebViewConfiguration*c=[WKWebViewConfiguration new];c.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeNone;
 c.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
 [c.userContentController addScriptMessageHandler:self name:@"voice"];
 if(test){[c.userContentController addUserScript:[[WKUserScript alloc]initWithSource:@"HTMLMediaElement.prototype.play=function(){this.volume=0;return Promise.resolve()}" injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];}
 NSRect vis=NSScreen.mainScreen.visibleFrame;
 NSRect sz=NSMakeRect(0,0,min(1190.,vis.size.width-30),min(750.,vis.size.height-46));
 window=[[NSWindow alloc]initWithContentRect:sz styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
 window.releasedWhenClosed=NO;window.delegate=self;window.title=@"LAST SUMMER    /    副驾";
 window.backgroundColor=[NSColor colorWithRed:.04 green:.09 blue:.11 alpha:1];window.appearance=[NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];window.contentMinSize=NSMakeSize(820,575);
 web=[[WKWebView alloc]initWithFrame:sz configuration:c];[web setValue:@NO forKey:@"drawsBackground"];web.navigationDelegate=self;
 window.contentView=web;
 NSMenu *menu=[NSMenu new],*appMenu=[NSMenu new],*ed=[NSMenu new];
 NSMenuItem*it=[NSMenuItem new];it.submenu=appMenu;[menu addItem:it];
 [appMenu addItemWithTitle:@"退出 Last Summer" action:@selector(terminate:) keyEquivalent:@"q"];
 NSMenuItem*mi=[NSMenuItem new];ed.title=@"编辑";mi.submenu=ed;[menu addItem:mi];
 [ed addItemWithTitle:@"剪切" action:@selector(cut:) keyEquivalent:@"x"];
 [ed addItemWithTitle:@"复制" action:@selector(copy:) keyEquivalent:@"c"];
 [ed addItemWithTitle:@"粘贴" action:@selector(paste:) keyEquivalent:@"v"];
 [ed addItemWithTitle:@"全选" action:@selector(selectAll:) keyEquivalent:@"a"];
 NSApp.mainMenu=menu;
 NSURL*u=[NSURL fileURLWithPath:add(resource,@"play.html")];[web loadFileURL:u allowingReadAccessToURL:u];
 [window center];if(!test){[window makeKeyAndOrderFront:nil];[NSApp activateIgnoringOtherApps:YES];}
}
@end
int main(int argc,char**argv){@autoreleasepool{
 resource=NSBundle.mainBundle.resourcePath;
 if(argc>2&&strcmp(argv[1],"--hear")==0){Hear h;for(int i=2;i<argc;i++){
 auto r=h.hearData([NSData dataWithContentsOfFile:[NSString stringWithUTF8String:argv[i]]]);printf("%s %s\n",argv[i],r.UTF8String);}return 0;}
 NSApplication*app=NSApplication.sharedApplication;[app setActivationPolicy:(argc>1?NSApplicationActivationPolicyAccessory:NSApplicationActivationPolicyRegular)];
 Host*host=[Host new];app.delegate=host;[app run];return 0;
}}
