import 'dart:async';

import 'package:flutter/material.dart';
import 'package:lms/core/theme/app_theme.dart';

/// Slider that shows one page at a time across the full width, with dots below.
class HomeSlider extends StatefulWidget {
  const HomeSlider({
    super.key,
    required this.itemCount,
    required this.height,
    required this.itemBuilder,
    this.autoPlay = false,
  });

  final int itemCount;
  final double height;
  final IndexedWidgetBuilder itemBuilder;

  /// Moves to the next page every few seconds, unless the phone is set to
  /// reduce motion.
  final bool autoPlay;

  @override
  State<HomeSlider> createState() => _HomeSliderState();
}

class _HomeSliderState extends State<HomeSlider> {
  static const _interval = Duration(seconds: 5);

  final _controller = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _restartTimer();
  }

  @override
  void didUpdateWidget(covariant HomeSlider oldWidget) {
    super.didUpdateWidget(oldWidget);
    // The list can get shorter on a refresh; the pages then move back by
    // themselves, and the dots must follow.
    if (_page >= widget.itemCount) {
      _page = widget.itemCount == 0 ? 0 : widget.itemCount - 1;
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  /// Also called after each page change, so a page the student swiped to
  /// stays for the full time.
  void _restartTimer() {
    _timer?.cancel();
    if (!widget.autoPlay) return;
    _timer = Timer.periodic(_interval, (_) {
      if (widget.itemCount < 2 || !_controller.hasClients) return;
      if (MediaQuery.disableAnimationsOf(context)) return;
      _controller.animateToPage(
        (_page + 1) % widget.itemCount,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeOutCubic,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          height: widget.height,
          child: PageView.builder(
            controller: _controller,
            itemCount: widget.itemCount,
            onPageChanged: (index) {
              setState(() => _page = index);
              _restartTimer();
            },
            itemBuilder: widget.itemBuilder,
          ),
        ),
        if (widget.itemCount > 1) ...[
          const SizedBox(height: 10),
          ExcludeSemantics(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                for (var i = 0; i < widget.itemCount; i++)
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    width: i == _page ? 18 : 6,
                    height: 6,
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(3),
                      color: i == _page
                          ? AppTheme.brandInk(context)
                          : AppTheme.inkSoft(context).withValues(alpha: 0.3),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}
